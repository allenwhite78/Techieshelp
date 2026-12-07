// IoT device provisioning: OpenSSL certificate commands, Azure IoT Hub connection strings, SAS tokens
// and DPS derived keys (computed in the browser with WebCrypto), MQTT settings, and AWS IoT CLI steps.

export type Spec = {
  platform: 'azure' | 'aws'; devices: string; hub: string; region: string; account: string
  auth: 'x509ca' | 'selfsigned' | 'sas'; keyType: 'ec' | 'rsa'; days: number; caDays: number; org: string; topicPrefix: string
}
export const EMPTY: Spec = { platform: 'azure', devices: 'sensor-0001', hub: 'contoso-iot-hub', region: 'eu-west-2', account: '123456789012', auth: 'x509ca', keyType: 'ec', days: 730, caDays: 3650, org: 'Contoso', topicPrefix: 'contoso' }
export const SAMPLE: Spec = { ...EMPTY, devices: 'sensor-0001\nsensor-0002\nsensor-0003' }

export const deviceList = (s: Spec) => s.devices.split(/[\s,]+/).map((d) => d.trim()).filter(Boolean)
const validId = (id: string) => /^[A-Za-z0-9\-.%_*?!(),:=@$']{1,128}$/.test(id)

const keyCmd = (t: Spec['keyType'], out: string) => (t === 'ec' ? `openssl ecparam -name prime256v1 -genkey -noout -out ${out}` : `openssl genrsa -out ${out} 2048`)

export function opensslCommands(s: Spec): string {
  const ids = deviceList(s)
  const L: string[] = []
  if (s.auth === 'x509ca') {
    L.push('# 1. Root CA (do this once; keep ca.key offline or in an HSM)', keyCmd(s.keyType, 'ca.key'), `openssl req -x509 -new -key ca.key -sha256 -days ${s.caDays} -subj "/O=${s.org}/CN=${s.org} IoT Root CA" -addext "basicConstraints=critical,CA:TRUE" -addext "keyUsage=critical,keyCertSign,cRLSign" -out ca.pem`, '')
    L.push('# 2. A key and certificate per device: the CN must equal the device ID')
    for (const id of ids) {
      L.push(keyCmd(s.keyType, `${id}.key`), `openssl req -new -key ${id}.key -subj "/O=${s.org}/CN=${id}" -out ${id}.csr`, `openssl x509 -req -in ${id}.csr -CA ca.pem -CAkey ca.key -CAcreateserial -days ${s.days} -sha256 -extfile <(printf "basicConstraints=CA:FALSE\\nkeyUsage=critical,digitalSignature\\nextendedKeyUsage=clientAuth") -out ${id}.pem`, '')
    }
    L.push('# Check a certificate', `openssl x509 -in ${ids[0] ?? 'device'}.pem -noout -subject -issuer -dates`)
  } else if (s.auth === 'selfsigned') {
    L.push('# A self-signed certificate per device; register each thumbprint with the platform')
    for (const id of ids) L.push(keyCmd(s.keyType, `${id}.key`), `openssl req -x509 -new -key ${id}.key -sha256 -days ${s.days} -subj "/CN=${id}" -out ${id}.pem`, `openssl x509 -in ${id}.pem -noout -fingerprint -sha256 | tr -d ':' | sed 's/.*=//'`, '')
  } else L.push('# Symmetric keys: no certificates needed. Generate the device key with the platform (see the CLI tab).')
  return L.join('\n')
}

export function azureCli(s: Spec): string {
  const ids = deviceList(s)
  const L = ['# Azure CLI with the IoT extension: az extension add --name azure-iot']
  if (s.auth === 'x509ca') L.push('# Upload and verify the CA once', `az iot hub certificate create --hub-name ${s.hub} --name ${s.org.toLowerCase()}-root-ca --path ca.pem --verified true`, '')
  for (const id of ids) {
    if (s.auth === 'x509ca') L.push(`az iot hub device-identity create --hub-name ${s.hub} --device-id ${id} --auth-method x509_ca`)
    else if (s.auth === 'selfsigned') L.push(`az iot hub device-identity create --hub-name ${s.hub} --device-id ${id} --auth-method x509_thumbprint --primary-thumbprint <SHA256 thumbprint of ${id}.pem>`)
    else L.push(`az iot hub device-identity create --hub-name ${s.hub} --device-id ${id} --auth-method shared_private_key`, `az iot hub device-identity connection-string show --hub-name ${s.hub} --device-id ${id}`)
  }
  return L.join('\n')
}

export function azureConnection(s: Spec, id: string) {
  const host = `${s.hub}.azure-devices.net`
  return {
    connectionString: s.auth === 'sas' ? `HostName=${host};DeviceId=${id};SharedAccessKey=<device primary key>` : `HostName=${host};DeviceId=${id};x509=true`,
    mqtt: [
      `Host: ${host}`, 'Port: 8883 (TLS; or 443 with MQTT over WebSockets)', `Client ID: ${id}`, `Username: ${host}/${id}/?api-version=2021-04-12`,
      s.auth === 'sas' ? 'Password: a SAS token (generate below)' : `Password: none; present ${id}.pem and ${id}.key as the client certificate`,
      `Publish telemetry to: devices/${id}/messages/events/`, `Subscribe to commands: devices/${id}/messages/devicebound/#`,
      'Twin: $iothub/twin/res/# and $iothub/twin/PATCH/properties/desired/#',
    ].join('\n'),
  }
}

export function awsCli(s: Spec): string {
  const ids = deviceList(s)
  const policy = `${s.topicPrefix}-device-policy`
  const doc = awsPolicy(s)
  const L = ['# AWS CLI v2', `aws iot describe-endpoint --endpoint-type iot:Data-ATS --region ${s.region}`, '', '# One least-privilege policy shared by all devices (scoped by thing name)', `aws iot create-policy --policy-name ${policy} --region ${s.region} --policy-document '${JSON.stringify(JSON.parse(doc))}'`, '']
  if (s.auth === 'x509ca') L.push('# Register your CA once (needs a verification certificate or SNI-only mode)', `aws iot register-ca-certificate --ca-certificate file://ca.pem --certificate-mode SNI_ONLY --set-as-active --region ${s.region}`, '')
  for (const id of ids) {
    L.push(`# ${id}`, `aws iot create-thing --thing-name ${id} --region ${s.region}`)
    if (s.auth === 'x509ca') L.push(`CERT_ARN=$(aws iot register-certificate --certificate-pem file://${id}.pem --ca-certificate-pem file://ca.pem --set-as-active --region ${s.region} --query certificateArn --output text)`)
    else L.push(`CERT_ARN=$(aws iot create-keys-and-certificate --set-as-active --certificate-pem-outfile ${id}.pem --private-key-outfile ${id}.key --region ${s.region} --query certificateArn --output text)`)
    L.push(`aws iot attach-policy --policy-name ${policy} --target "$CERT_ARN" --region ${s.region}`, `aws iot attach-thing-principal --thing-name ${id} --principal "$CERT_ARN" --region ${s.region}`, '')
  }
  L.push('# Devices also need the Amazon Root CA 1 to trust the endpoint: https://www.amazontrust.com/repository/AmazonRootCA1.pem')
  return L.join('\n')
}

export function awsPolicy(s: Spec): string {
  const arn = (t: string) => `arn:aws:iot:${s.region}:${s.account}:${t}`
  const thing = '${iot:Connection.Thing.ThingName}'
  return JSON.stringify({
    Version: '2012-10-17',
    Statement: [
      { Effect: 'Allow', Action: 'iot:Connect', Resource: arn(`client/${thing}`), Condition: { Bool: { 'iot:Connection.Thing.IsAttached': 'true' } } },
      { Effect: 'Allow', Action: 'iot:Publish', Resource: [arn(`topic/${s.topicPrefix}/${thing}/*`), arn(`topic/$aws/things/${thing}/shadow/*`)] },
      { Effect: 'Allow', Action: 'iot:Subscribe', Resource: [arn(`topicfilter/${s.topicPrefix}/${thing}/cmd/*`), arn(`topicfilter/$aws/things/${thing}/shadow/*`)] },
      { Effect: 'Allow', Action: 'iot:Receive', Resource: [arn(`topic/${s.topicPrefix}/${thing}/cmd/*`), arn(`topic/$aws/things/${thing}/shadow/*`)] },
    ],
  }, null, 2)
}

export function awsMqtt(s: Spec, id: string) {
  return [`Host: <prefix>-ats.iot.${s.region}.amazonaws.com (from describe-endpoint)`, 'Port: 8883 (TLS with client certificate; 443 with ALPN x-amzn-mqtt-ca)', `Client ID: ${id} (must match the thing name for this policy)`, `Certificate: ${id}.pem, private key: ${id}.key, CA: AmazonRootCA1.pem`, `Publish telemetry to: ${s.topicPrefix}/${id}/telemetry`, `Subscribe to commands: ${s.topicPrefix}/${id}/cmd/#`].join('\n')
}

// --- Crypto (WebCrypto; runs in the browser, keys never leave the page) ---
const b64ToBytes = (b64: string) => Uint8Array.from(atob(b64.trim()), (c) => c.charCodeAt(0))
const bytesToB64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b)))
async function hmac(keyB64: string, message: string) {
  const key = await crypto.subtle.importKey('raw', b64ToBytes(keyB64), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return bytesToB64(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message)))
}
export function isBase64Key(k: string) { try { return k.trim().length > 0 && b64ToBytes(k).length >= 16 } catch { return false } }

/** Azure IoT Hub SAS token for a device (or with a policy name for hub-level access). */
export async function sasToken(resourceUri: string, keyB64: string, expirySec: number, policy = '') {
  const sr = encodeURIComponent(resourceUri)
  const sig = encodeURIComponent(await hmac(keyB64, `${sr}\n${expirySec}`))
  return `SharedAccessSignature sr=${sr}&sig=${sig}&se=${expirySec}${policy ? `&skn=${policy}` : ''}`
}

/** DPS symmetric-key group enrollment: each device's key is HMAC-SHA256(group key, registration ID). */
export async function derivedKey(groupKeyB64: string, registrationId: string) {
  return hmac(groupKeyB64, registrationId)
}

export function checks(s: Spec): { level: 'warn' | 'info'; text: string }[] {
  const out: { level: 'warn' | 'info'; text: string }[] = []
  const ids = deviceList(s)
  if (!ids.length) out.push({ level: 'warn', text: 'Add at least one device ID.' })
  const bad = ids.filter((i) => !validId(i))
  if (bad.length) out.push({ level: 'warn', text: `Device IDs can only use letters, digits and - . % _ * ? ! ( ) , : = @ $ ' (up to 128): ${bad.join(', ')}.` })
  if (new Set(ids).size !== ids.length) out.push({ level: 'warn', text: 'Duplicate device IDs.' })
  if (s.platform === 'aws' && ids.some((i) => /[^A-Za-z0-9:_-]/.test(i))) out.push({ level: 'warn', text: 'AWS thing names can only use letters, digits, colons, underscores and hyphens.' })
  if (s.auth === 'sas') out.push({ level: 'info', text: 'Symmetric keys are simple but every device stores a shared secret. Prefer X.509 certificates with keys in a secure element for production fleets.' })
  if (s.auth === 'selfsigned' && ids.length > 20) out.push({ level: 'info', text: 'Self-signed certificates mean registering a thumbprint per device. A CA (or DPS / fleet provisioning) scales better.' })
  if (s.days > 825 && s.auth !== 'sas') out.push({ level: 'info', text: `Device certificates valid for ${s.days} days need a renewal plan before they expire; long-lived devices often need over-the-air certificate rotation.` })
  if (s.keyType === 'rsa') out.push({ level: 'info', text: 'EC P-256 keys are smaller and faster than RSA 2048 on microcontrollers, and supported by both platforms.' })
  return out
}
