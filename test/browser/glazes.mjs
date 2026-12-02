// Headless Chromium against the demo: glazes with several types (cards, type filters, and the form's checkboxes),
// glazes saved with a single type (from before several were allowed), adding a new type from the form, and the
// glaze notes field surviving a save and a reload.
import assert from "node:assert/strict";
import { browser, finish } from "../lib.mjs";

const B = await browser("glazes");
const cardId = (name) => B.ev(`[...document.querySelectorAll('.glaze-card')].find((c) => c.querySelector('.gname').textContent === ${JSON.stringify(name)})?.dataset.glaze`);
const pills = (name) => B.ev(`[...[...document.querySelectorAll('.glaze-card')].find((c) => c.querySelector('.gname').textContent === ${JSON.stringify(name)}).querySelectorAll('.pill')].map((p) => p.textContent)`);
const shownNames = () => B.ev(`[...document.querySelectorAll('.glaze-card .gname')].map((e) => e.textContent).sort()`);
const checked = () => B.ev(`[...document.querySelectorAll('#gfTypes input:checked')].map((i) => i.value)`);
const openGlaze = async (name) => {
  await B.click(`.glaze-card[data-glaze="${await cardId(name)}"]`);
  await B.until(`document.getElementById('glazeDlg').open`);
};
const save = async () => {
  await B.click(`#glazeForm button[type=submit]`);
  await B.until(`!document.getElementById('glazeDlg').open`);
};

await B.click(`nav.tabs a[data-view=glazes]`);
await B.until(`document.querySelectorAll('.glaze-card').length === 5`);

// Cards show every type; a glaze saved with a single "type" still shows it.
assert.deepEqual(await pills("Textured Turquoise"), ["Float", "Stable"]);
assert.deepEqual(await pills("Temmoku"), ["Stable"]);

// A type filter matches every glaze that has that type among others.
await B.click(`.chip[data-gtype="Float"]`);
await B.until(`document.querySelectorAll('.glaze-card').length === 1`);
assert.deepEqual(await shownNames(), ["Textured Turquoise"]);
await B.click(`.chip[data-gtype="Stable"]`);
await B.until(`document.querySelectorAll('.glaze-card').length === 4`);
assert.deepEqual(await shownNames(), ["Oatmeal", "Smokey Merlot", "Temmoku", "Textured Turquoise"]);
await B.click(`.chip[data-gtype=""]`);
await B.until(`document.querySelectorAll('.glaze-card').length === 5`);

// The form checks the glaze's types and shows its notes.
await openGlaze("Blue Rutile");
assert.deepEqual(await checked(), ["Fluid"]);
assert.match(await B.ev(`document.getElementById('gfNotes').value`), /keep it off the bottom third/);
await B.click(`#gfTypes input[value="Float"]`);
assert.deepEqual(await checked(), ["Float", "Fluid"]); // in the Lists' order

// Adding a new type from the form checks it and puts it in the Lists.
await B.click(`#gfTypeNewBtn`);
await B.until(`!document.getElementById('gfTypeAdd').hidden`);
await B.click(`#gfTypeNew`);
await B.send("Input.insertText", { text: "Crawl" });
await B.click(`#gfTypeAddBtn`);
await B.until(`[...document.querySelectorAll('#gfTypes input:checked')].some((i) => i.value === 'Crawl')`);
await B.ev(`document.getElementById('gfNotes').value = 'Two coats, cone 6.'`);
await save();
await B.until(`[...document.querySelectorAll('.glaze-card .pill')].some((p) => p.textContent === 'Crawl')`);
assert.deepEqual(await pills("Blue Rutile"), ["Float", "Fluid", "Crawl"]);

// Unchecking every type is refused.
await openGlaze("Oatmeal");
await B.click(`#gfTypes input[value="Stable"]`);
await B.click(`#glazeForm button[type=submit]`);
await B.until(`document.getElementById('glazeStatus').textContent.includes('at least one type')`);
await B.key("Escape", "Escape", 27);
await B.until(`!document.getElementById('glazeDlg').open`);

// Saving a glaze that had a single "type" keeps it, and everything survives a reload.
await openGlaze("Temmoku");
assert.deepEqual(await checked(), ["Stable"]);
await save();
await B.click(`nav.tabs a[data-view=log]`); // the reload waits for the log's cards
await B.reload();
await B.click(`nav.tabs a[data-view=glazes]`);
await B.until(`document.querySelectorAll('.glaze-card').length === 5`);
assert.deepEqual(await pills("Blue Rutile"), ["Float", "Fluid", "Crawl"]);
assert.deepEqual(await pills("Temmoku"), ["Stable"]);
await openGlaze("Blue Rutile");
assert.equal(await B.ev(`document.getElementById('gfNotes').value`), "Two coats, cone 6.");
assert.ok(await B.ev(`[...document.querySelectorAll('#gfTypes input')].some((i) => i.value === 'Crawl')`), "the new type is in the list");

B.close();
finish("browser glazes");
