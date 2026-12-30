# Inventory and replenishment assistant

[Simplified Chinese](README.md) · English

Calculate replenishment from sales, stock and lead time.

Runs locally in your browser. No account or paid API is required. Demo data is fictional.

[Open online](https://tianchaodaxing-beep.github.io/pandao-inventory/?lang=en) · [Download](https://github.com/tianchaodaxing-beep/pandao-inventory/releases/latest) · [All projects](https://github.com/tianchaodaxing-beep/pandao-open-tools)


## What's new in 1.1.0

- Fixes the blind spot where incoming stock hid a stockout: when available stock is 0, or available days fall below the lead time, the tool now reports “Out of stock now” or “Critically low” instead of “Sufficient stock”.
- Adds a stockout date, suggested carton quantity (rounded by pack size) and one-click copy of the purchase order list.
- Adds three cross-market presets (Korea seller, China cross-border, overseas team) with one-step undo; batch results are sorted by risk and can be filtered by risk.
- Upgrades the interface to the bright porcelain flagship style: warm porcelain background, white soft-shadow cards, frosted left navigation, royal blue interactions, a 3D panda companion and a live status badge.
- The “Demo data” badge hides automatically after any edit or import; printing produces a white A4 replenishment sheet; everything runs offline with zero external requests.

## Getting started

Download and extract the ZIP, then open `index.html`. On Windows you can double-click `Start-tool.cmd`. Keep the entire extracted folder together. Click **English** in the header; use the same button to return to Chinese. Language selection preserves current inputs. Use `?lang=en` for a direct English page.

1. Enter product ID, average daily sales, current stock, incoming stock and reserved stock.
2. Enter lead time, safety stock days, reorder interval, pack quantity and minimum order quantity.
3. Calculate an individual product or import a batch using the template.

## Files and data

Spreadsheet import supports `.xlsx`, `.xls`, `.csv` and `.tsv`. Only the first worksheet is read. A spreadsheet is limited to 20,000 rows and 10 MB. Text-file support varies by tool.

Spreadsheet templates and export headers follow the selected language. Chinese and English template headers can both be imported. User-entered content and numeric results are retained as entered. Data is processed on your device and is not uploaded by the tool. External feedback links open GitHub. Export any data you need before closing: inputs are not saved automatically.

## Supported scope

Recommendations use the average sales you provide. They do not predict seasonality, stockout losses or sudden demand. Stock, sales and pack sizes must use the same quantity unit.

## Development and licensing

Run `npm test` with Node.js 20 or later. Using the page requires no Node.js installation or runtime dependency.

Version 1.0.5 fixes year-end date handling.

Starting with version 1.0.5, the tool is free for personal and non-commercial use. Commercial use requires a separate written license. Contact [tianchaodaxing@gmail.com](mailto:tianchaodaxing@gmail.com).

Version 1.0.4 and earlier releases retain their original MIT license.

See the [license](LICENSE). SheetJS Community Edition 0.20.3 uses Apache-2.0. See [third-party notices](THIRD_PARTY_NOTICES.md).

## Feedback

Use the [issue tracker](https://github.com/tianchaodaxing-beep/pandao-inventory/issues) to describe your use case and expected result. Use fictional examples in public reports; do not post customer data or credentials.

## Contact

Project enquiries and collaboration: [tianchaodaxing@gmail.com](mailto:tianchaodaxing@gmail.com)
