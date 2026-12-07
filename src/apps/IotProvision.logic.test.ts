import { createHmac } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, awsCli, awsPolicy, azureCli, azureConnection, checks, derivedKey, deviceList, opensslCommands, sasToken } from './IotProvision.logic'

const KEY = Buffer.from('0123456789abcdef0123456789abcdef').toString('base64')

describe('IoT provisioning helper', () => {
  it('generates a SAS token matching a reference HMAC', async () => {
    const uri = 'contoso-iot-hub.azure-devices.net/devices/sensor-0001'
    const se = 1893456000
    const token = await sasToken(uri, KEY, se)
    const sr = encodeURIComponent(uri)
    const expected = encodeURIComponent(createHmac('sha256', Buffer.from(KEY, 'base64')).update(`${sr}\n${se}`).digest('base64'))
    expect(token).toBe(`SharedAccessSignature sr=${sr}&sig=${expected}&se=${se}`)
    expect(await sasToken(uri, KEY, se, 'iothubowner')).toMatch(/&skn=iothubowner$/)
  })
  it('derives DPS device keys', async () => {
    const expected = createHmac('sha256', Buffer.from(KEY, 'base64')).update('sensor-0001').digest('base64')
    expect(await derivedKey(KEY, 'sensor-0001')).toBe(expected)
  })
  it('writes OpenSSL commands with CN = device ID', () => {
    const t = opensslCommands(SAMPLE)
    expect(t).toContain('openssl ecparam -name prime256v1 -genkey -noout -out ca.key')
    expect(t).toContain('-subj "/O=Contoso/CN=sensor-0002"')
    expect(t).toContain('extendedKeyUsage=clientAuth')
    expect(opensslCommands({ ...SAMPLE, keyType: 'rsa' })).toContain('openssl genrsa -out ca.key 2048')
  })
  it('writes Azure CLI commands and connection details', () => {
    expect(azureCli(SAMPLE)).toContain('az iot hub device-identity create --hub-name contoso-iot-hub --device-id sensor-0003 --auth-method x509_ca')
    const c = azureConnection(SAMPLE, 'sensor-0001')
    expect(c.connectionString).toBe('HostName=contoso-iot-hub.azure-devices.net;DeviceId=sensor-0001;x509=true')
    expect(c.mqtt).toContain('devices/sensor-0001/messages/events/')
  })
  it('writes a least-privilege AWS policy and CLI', () => {
    const p = JSON.parse(awsPolicy(SAMPLE))
    expect(p.Statement[0].Resource).toBe('arn:aws:iot:eu-west-2:123456789012:client/${iot:Connection.Thing.ThingName}')
    expect(p.Statement[0].Condition.Bool['iot:Connection.Thing.IsAttached']).toBe('true')
    const cli = awsCli({ ...SAMPLE, platform: 'aws', auth: 'selfsigned' })
    expect(cli).toContain('aws iot create-thing --thing-name sensor-0002')
    expect(cli).toContain('create-keys-and-certificate')
  })
  it('parses device lists and checks IDs', () => {
    expect(deviceList({ ...EMPTY, devices: 'a, b\nc' })).toEqual(['a', 'b', 'c'])
    expect(checks({ ...EMPTY, devices: 'ok-1 ok-1' }).map((c) => c.text).join(' ')).toMatch(/Duplicate/)
    expect(checks({ ...EMPTY, platform: 'aws', devices: 'bad.name' }).map((c) => c.text).join(' ')).toMatch(/thing names/)
  })
})
