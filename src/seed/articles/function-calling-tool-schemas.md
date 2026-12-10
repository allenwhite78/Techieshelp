---
title: "Function Calling: Designing Tool Schemas LLMs Use Correctly"
slug: function-calling-tool-schemas
excerpt: "Tools let a language model ask your code to search, create tickets or look up users. Whether it calls them correctly depends mostly on names, descriptions and schemas. Here's how to design tools that models pick and fill in reliably, across OpenAI, Anthropic, Gemini and MCP."
inShort: "A model chooses tools from their names and descriptions, so say what each tool does, when to use it and when not to. Use enums, ranges and formats so invalid values are impossible rather than merely unlikely, and always validate arguments in your code, even with strict mode."
category: ai
tags: [llm, api]
seoTitle: "Function Calling: Designing Tool Schemas | Techies Help"
metaDescription: "How to design tool definitions for LLM function calling: names, descriptions, JSON Schema, enums, strict mode and validation across providers."
relatedApp: tool-schema-builder
keyTakeaways:
  - "The model chooses tools from their descriptions, so say what each does, when to use it and when not to."
  - "Use enums, ranges and formats so invalid values are impossible rather than merely unlikely."
  - "Always validate arguments in your code, even with strict mode."
faqs:
  - question: "How many tools can I give a model?"
    answer: "Models handle dozens, but accuracy drops as tools overlap. Keep each tool distinct, and consider loading only the tools relevant to the current task."
  - question: "What is MCP?"
    answer: "The Model Context Protocol, an open standard for exposing tools and data to AI applications. An MCP server lists its tools with a name, description and JSON Schema input, much like provider tool definitions."
  - question: "Should tools that change data ask for confirmation?"
    answer: "Yes. Let the model propose the call, show it to a person, and execute only after approval for anything that sends messages, changes records or spends money."
---

# Function Calling: Designing Tool Schemas LLMs Use Correctly

With function calling, a model doesn't run code itself. It reads a list of tools you describe, decides one would help, and returns the tool name and arguments as JSON. Your code checks them, runs the function and sends the result back. The model's accuracy depends heavily on how you describe those tools.

> **Build one:** The free [Tool Definition & JSON Schema Builder](https://techieshelp.com/apps/tool-schema-builder) turns one parameter list into OpenAI, Anthropic, Gemini and MCP formats, and validates real calls.

## Names

Use `verb_noun` in snake_case: `create_incident`, `search_knowledge_base`, `get_user`. Providers allow letters, digits, underscores and hyphens up to 64 characters. Avoid near-duplicates such as `find_user` and `lookup_user`: the model will pick one at random.

## Descriptions do the work

The description is what the model reads when choosing. A good one says:

- what the tool does
- when to use it
- when **not** to use it
- anything about the result the model needs to know

"Create a new incident in the IT service desk. Use when the user reports something broken. Do not use for equipment or access requests" is far better than "Creates a ticket".

Every parameter needs a description too, with units and formats: "Impact: 1 = one person, 2 = a team, 3 = a site."

## Constrain values

Free text invites invention. Use JSON Schema to make bad values impossible:

- `enum` for categories, priorities and statuses
- `minimum` and `maximum` for numbers
- `maxLength` for summaries
- `format` for emails, dates and URIs
- `required` for what the function genuinely needs

## Provider differences

- **OpenAI** wraps the schema in a function object. Strict mode guarantees arguments match the schema, but every property must be listed as required, so optional fields become nullable and objects need `additionalProperties: false`.
- **Anthropic** uses `name`, `description` and `input_schema`.
- **Gemini** uses `functionDeclarations` with an OpenAPI-style schema that doesn't support every JSON Schema keyword.
- **MCP** servers list tools with `name`, `description` and `inputSchema`.

## Validate anyway

Even with strict modes, validate arguments in your code before acting: check types, ranges, and that the user is allowed to do what the call asks. Call downstream systems with the end user's permissions, not a powerful service account, and require human approval for actions that change things. A model that has been tricked by [prompt injection](https://techieshelp.com/apps/prompt-injection-tests) will produce perfectly valid arguments.

## Keep tools small

One tool, one job. If a tool needs more than about a dozen parameters, split it or group optional settings into an object. Smaller tools are easier for the model to choose and easier for you to secure.
