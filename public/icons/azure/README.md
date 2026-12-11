# Azure architecture icons

- **Source:** https://learn.microsoft.com/azure/architecture/icons/ (`Azure_Public_Service_Icons_V25.zip`)
- **Version:** V25
- **Downloaded:** supplied by Chalks, 8 December 2026
- **Files here:** only the icons listed in `src/walkthroughs/icons/manifest.ts`, copied unchanged, renamed by key.
- **`studio/`:** the full set for Diagram Studio, copied unchanged by `npm run icons:studio` (11 December 2026): every icon in the package, once each (an icon listed in several categories is kept under its main one). `studio/manifest.json` lists each icon's key, product name and category. Studio draws them with `<image>`, so they're never altered, and shows the product name with every icon, even after a user renames it.

## Usage terms (from Microsoft_Terms_of_Use.pdf and Azure_Icons_FAQ.pdf in the package)

- **Permitted:** "Microsoft permits the use of these icons in architectural diagrams, training materials, or documentation. You may copy, distribute, and display the icons only for the permitted use unless granted explicit permission by Microsoft. Microsoft reserves all other rights."
- **Do:** use the icons to show how products work together. Put the full product name near each icon, but not overlapping it. Use the icons as they appear in Azure.
- **Don't:** crop, flip or rotate icons. Don't distort or change their shape. Don't use them to represent any other product or service.

How we follow that:

- Use them only inside Azure and Microsoft cloud walkthroughs and Diagram Studio diagrams, and their exports. Never in template files, cheat sheet PDFs, social preview images or marketing.
- Always show the full product name under the icon.
- Highlights are a ring around the icon, never a recolour.
- V25 has no standalone Microsoft Entra ID icon, so Entra ID is drawn as a labelled box rather than borrowing another product's icon.

Microsoft, Azure, Entra and Intune are trademarks of the Microsoft group of companies.
