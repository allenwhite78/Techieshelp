---
title: "C4 vs ArchiMate: Drawing Architecture Diagrams People Can Read"
slug: c4-vs-archimate-architecture-diagrams
excerpt: "C4 and ArchiMate both promise clearer architecture diagrams, but they suit different audiences. Here's what each one is for, how their elements map to each other, and how to draw a landscape once and get both."
inShort: "Use C4 for software teams, with four zoom levels and a handful of box types, and ArchiMate for enterprise architecture across business, application and technology layers. The two map cleanly, so keep one model of your landscape and generate both kinds of view from it."
category: architecture
tags: [documentation]
seoTitle: "C4 vs ArchiMate: Architecture Diagrams | Techies Help"
metaDescription: "What C4 and ArchiMate are for, how their elements map to each other, the ArchiMate notation explained, and how to keep one model that produces both views."
relatedApp: architecture-diagram-generator
keyTakeaways:
  - "C4 is for software teams: four zoom levels and a handful of box types. ArchiMate is for enterprise architecture: business, application and technology layers with a formal notation."
  - "They map cleanly: a C4 person is a Business Actor, a software system or container is an Application Component, and a deployment node is a Node or Device."
  - "Keep one model of your landscape and generate the views from it, instead of redrawing the same systems in every tool."
faqs:
  - question: "Do I need a modelling tool to use ArchiMate?"
    answer: "Not to start. You can describe a landscape as text and generate the diagram, then import it into Archi (free and open source) when you need a full repository with views, properties and analysis."
  - question: "Which relationship should I use between two systems?"
    answer: "Use Flow when information moves from one system to another, and label it with what moves. Use Serving when one system provides functionality that another uses, such as a platform serving an application or an application serving its users. Triggering is for one process starting another."
  - question: "Is ArchiMate free to use?"
    answer: "The specification is published by The Open Group and free to read and apply in your own work. ArchiMate is a registered trademark of The Open Group, and certification and commercial tools are paid."
---

# C4 vs ArchiMate: Drawing Architecture Diagrams People Can Read

Most architecture diagrams fail for the same reason: every box means something different. One rectangle is a server, the next is a team, a third is a business process, and an arrow might mean "calls", "sends data to" or "depends on". C4 and ArchiMate both fix this by giving boxes and lines agreed meanings. They just do it for different audiences.

> **Draw yours:** The free [C4 & ArchiMate Diagram Generator](https://techieshelp.com/apps/architecture-diagram-generator) turns a simple text description (or a Chalkimate Excel file) into an ArchiMate 3.2 view with real notation and routed lines, plus C4 diagrams and exports for Archi and draw.io.

## C4: four zoom levels for software teams

C4, created by Simon Brown, describes software at four levels of detail, like zooming in on a map:

1. **System context:** your system, the people who use it and the other systems it talks to.
2. **Containers:** the applications and data stores inside your system, such as a web app, an API and a database.
3. **Components:** the main building blocks inside one container.
4. **Code:** classes and functions, usually generated rather than drawn.

C4 deliberately has only a few element types (person, software system, container, component) and one kind of relationship, a labelled arrow. That makes it quick to learn, and it works well in pull requests and design documents. Mermaid and PlantUML can both draw it from text.

## ArchiMate: one language for the whole enterprise

ArchiMate, from The Open Group, covers more ground. It splits architecture into **layers**: business (actors, roles, processes, services), application (components, functions, interfaces, data) and technology (nodes, devices, system software, networks). There are also strategy, motivation and implementation layers for capabilities, goals and projects.

Each element has a defined shape and a small icon in its top-right corner, and each layer has a standard colour: yellow for business, light blue for application and green for technology. An application component has a box icon with two tabs; a function has a chevron like a bookmark; a node is drawn as a 3D box.

Relationships have defined meanings and line styles too:

- **Flow** (dashed line, filled arrowhead): information or value moves from one element to another.
- **Serving** (solid line, open arrowhead): one element provides functionality to another.
- **Realization** (dashed line, hollow triangle): one element makes another real, such as an artifact realising an application.
- **Composition** and **aggregation** (filled and hollow diamonds): one element is made of others.
- **Triggering**, **access**, **assignment**, **specialization**, **influence** and **association** cover the rest.

That precision is why enterprise architects use it for application landscapes, impact analysis and roadmaps: a diagram can be checked against the rules, not just looked at.

## How C4 and ArchiMate map to each other

The two notations line up well, so one model can produce both:

| C4 | ArchiMate |
|---|---|
| Person | Business Actor |
| Software system | Application Component |
| Container | Application Component (or System Software for runtimes and databases) |
| Component | Application Function, or a nested Application Component |
| Deployment node | Node or Device |
| Relationship | Flow (data moving) or Serving (used by) |

In practice that means describing your landscape once (the capability groups, the systems in each, what each system does, who uses them, what they run on and what flows between them) and generating an ArchiMate view for architecture boards and C4 diagrams for engineering teams.

## Making a landscape diagram that reads well

A few habits make the biggest difference, whichever notation you use:

- **Group systems by capability**, such as Online Sales, Supply Chain or Finance, not by department or vendor. The groups give readers a map before they read any box.
- **Label every flow with what moves**: "Card payment" or "Stock positions", not "API" or "integration".
- **Put people at the top and infrastructure at the bottom.** Serving arrows then point upwards, from technology to applications and from applications to people.
- **Route lines round boxes, never through them**, and keep parallel lines apart. That's where hand-drawn diagrams usually fall down, and why automatic orthogonal routing helps.
- **Show a legend of only the types you used.** A full ArchiMate legend has dozens of shapes nobody needs.
- **Keep the model in a format you can edit.** A spreadsheet or text file can be reviewed, versioned and regenerated; a hand-drawn picture has to be redrawn.

## From picture to model

If your current diagrams are in Visio, PowerPoint or draw.io, start by listing what's on them: the groups, the systems, the functions inside each system and the labelled lines between them. If you use Chalkimate, the offline tool that converts diagrams into ArchiMate Visio files, its landscape workbook is the same format this generator imports, so the two can share one file. From there you can export to Archi for a proper repository, to draw.io for quick edits, or to Mermaid for documentation that lives next to the code.
