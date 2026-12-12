/**
 * Techies Help MCP server: free IT tools for AI agents, running on your own machine.
 * Transport: stdio. No network calls, no telemetry, nothing stored. Tool logic is the same code as techieshelp.com.
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { MCP_TOOLS, resultUrl } from '../../../src/mcp/tools'

declare const __VERSION__: string

export function createServer(): McpServer {
  const server = new McpServer({ name: 'techieshelp', version: __VERSION__ })
  for (const t of MCP_TOOLS) {
    server.registerTool(
      t.name,
      { title: t.title, description: `${t.description} Runs locally; nothing is sent anywhere.`, inputSchema: t.input, annotations: { readOnlyHint: true, openWorldHint: false } },
      async (args: Record<string, unknown>) => {
        try {
          const text = await t.run(args)
          return { content: [{ type: 'text' as const, text: `${text}\n\nFull tool: ${resultUrl(t.slug)}` }], isError: /^Error:/.test(text) }
        } catch (e) {
          return { content: [{ type: 'text' as const, text: `Error: ${(e as Error).message}` }], isError: true }
        }
      },
    )
  }
  return server
}

const server = createServer()
await server.connect(new StdioServerTransport())
