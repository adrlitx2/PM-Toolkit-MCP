// Paste your own list, and clear the sample. Everything here stays in the browser, like the rest of the tool.
// useListTools returns the two buttons for the tool's top bar and the panel that sits under it.
import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { readTable, sameItems, MAX_ROWS } from "./paste-model.js";

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function PastePanel({ fields, noun, has, onAdd, onClose, note }) {
  const [text, setText] = useState("");
  const id = useId();
  const area = useRef(null);
  useEffect(() => { area.current?.focus(); }, []);
  const t = useMemo(() => readTable(text, fields), [text, fields]);
  const shown = t.used.map((u) => u.field);
  const ok = t.count > 0 && !t.noName;
  return (
    <section className="pl-panel" role="region" aria-labelledby={id + "h"} onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
      <h2 className="pl-h" id={id + "h"}>Paste your list</h2>
      <label className="pl-lab" htmlFor={id + "t"}>Copy the rows from a spreadsheet, heading row included, and paste them here</label>
      <textarea id={id + "t"} ref={area} className="pl-text" rows={6} value={text} onChange={(e) => setText(e.target.value)} aria-describedby={id + "k " + id + "s"} spellCheck={false} />
      <p className="pl-keys" id={id + "k"}>Headings it reads: {fields.map((f) => f.label).join(", ")}. Each score has to fit its field, or it's left blank for you to fill in. What you paste stays in this browser.</p>
      <div className="pl-sum" id={id + "s"} aria-live="polite">
        {!text.trim() ? null : t.noName ? (
          <p className="pl-warn">No column is headed with a name for each {noun.one}, so nothing can be added. Head that column {fields.find((f) => f.name).label}.</p>
        ) : (<>
          <p><b>{t.count ? `${plural(t.count, noun.one, noun.many)} ready to add.` : `No ${noun.many} found yet.`}</b>{t.cut ? ` Only the first ${MAX_ROWS} rows are read; ${t.cut} more were left out.` : ""}</p>
          {!t.header && <p>No heading in the first row matches a field, so the first row is read as {noun.one === "item" ? "an item" : "an " + noun.one} and only the first column is read, as names. Add a heading row to bring in scores.</p>}
          {t.header && <p>Columns read: {t.used.map((u) => (u.col.trim() === u.field.label ? u.field.label : `${u.col.trim()} as ${u.field.label}`)).join(", ")}.</p>}
          {t.unused.length > 0 && <p className="pl-warn">Not read, because no field matches: {t.unused.join(", ")}.</p>}
          {t.bad.map((b) => <p className="pl-warn" key={b.field.k}>{plural(b.n, "value", "values")} under {b.field.label} didn't fit, such as "{String(b.eg).slice(0, 24)}", and {b.n === 1 ? "was" : "were"} left blank. {b.field.rule}</p>)}
          {note && <p>{note}</p>}
          {t.count > 0 && (
            <div className="pl-prev" tabIndex={0} role="group" aria-label={`The first ${Math.min(3, t.count)} rows as they'll be added`}>
              <table>
                <caption>The first {Math.min(3, t.count)} as they'll be added</caption>
                <thead><tr>{shown.map((f) => <th scope="col" key={f.k}>{f.label}</th>)}</tr></thead>
                <tbody>{t.preview.map((r, i) => <tr key={i}>{shown.map((f) => <td key={f.k}>{r[f.k] === undefined || r[f.k] === "" ? <span className="pl-blank">blank</span> : f.show ? f.show(r[f.k]) : String(r[f.k])}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )}
        </>)}
      </div>
      <div className="pl-acts">
        <button type="button" className="btn primary" disabled={!ok} onClick={() => onAdd(t.rows, false)}>{ok ? `Add ${plural(t.count, noun.one, noun.many)}` : `Add ${noun.many}`}</button>
        {has > 0 && <button type="button" className="btn" disabled={!ok} onClick={() => onAdd(t.rows, true)}>Replace the {plural(has, noun.one, noun.many)} with these</button>}
        <button type="button" className="btn ghost" onClick={onClose}>Cancel</button>
      </div>
    </section>
  );
}

// items: the current list. sample: the sample's items. make(row): a new item from a pasted row (blanks for the rest).
// apply(nextItems, extra): writes the list. snapshot()/restore(s): the whole tool state, for undo.
export function useListTools({ items, sample, fields, noun, make, apply, snapshot, restore, note }) {
  const [mode, setMode] = useState(null); // null | "paste" | "confirm"
  const [undo, setUndo] = useState(null); // { msg, state }
  const pasteBtn = useRef(null), blankBtn = useRef(null), undoBtn = useRef(null);
  const isSample = sameItems(items, sample);
  const close = (ref) => { setMode(null); setTimeout(() => ref.current?.focus(), 0); };
  const done = (msg, state) => { setUndo({ msg, state }); setMode(null); setTimeout(() => undoBtn.current?.focus(), 0); };

  const clear = () => { const s = snapshot(); apply([], { cleared: true }); done(isSample ? "The sample is cleared." : `Your ${plural(items.length, noun.one, noun.many)} ${items.length === 1 ? "is" : "are"} cleared.`, s); };
  const onBlank = () => { if (!items.length) return; if (isSample) clear(); else setMode("confirm"); };
  const onAdd = (rows, replace) => {
    const s = snapshot();
    const added = rows.map(make);
    // Pasting into the untouched sample replaces it: the sample was only there to show how the tool works.
    const swap = replace || isSample;
    apply(swap ? added : [...items, ...added], { cleared: swap });
    done(`Added ${plural(added.length, noun.one, noun.many)}${swap && items.length ? `, in place of ${isSample ? "the sample" : `the ${plural(items.length, noun.one, noun.many)} you had`}` : ""}.`, s);
  };

  const buttons = (<>
    <button type="button" className="btn" ref={pasteBtn} aria-expanded={mode === "paste"} onClick={() => setMode(mode === "paste" ? null : "paste")}>Paste a list</button>
    <button type="button" className="btn" ref={blankBtn} disabled={!items.length} onClick={onBlank}>Start blank</button>
  </>);

  const panel = (<>
    {mode === "paste" && <PastePanel fields={fields} noun={noun} has={isSample ? 0 : items.length} onAdd={onAdd} onClose={() => close(pasteBtn)}
      note={isSample && items.length ? `They replace the sample${note ? ". " + note : ""}.` : note ? note + "." : ""} />}
    {mode === "confirm" && (
      <div className="pl-panel pl-confirm" role="alertdialog" aria-labelledby="pl-cq" aria-describedby="pl-cd" onKeyDown={(e) => { if (e.key === "Escape") close(blankBtn); }}>
        <p className="pl-h" id="pl-cq">Clear all {plural(items.length, noun.one, noun.many)}?</p>
        <p id="pl-cd">This list has {noun.many} you entered or changed, not only the sample. You can undo it right after.</p>
        <div className="pl-acts">
          <button type="button" className="btn primary" autoFocus onClick={clear}>Clear the list</button>
          <button type="button" className="btn ghost" onClick={() => close(blankBtn)}>Keep them</button>
        </div>
      </div>
    )}
    <div className="pl-undo-wrap" role="status" aria-live="polite">
      {undo && (
        <div className="pl-undo">
          <span>{undo.msg}</span>
          <button type="button" className="btn" ref={undoBtn} onClick={() => { restore(undo.state); setUndo(null); setTimeout(() => pasteBtn.current?.focus(), 0); }}>Undo</button>
          <button type="button" className="btn ghost" aria-label="Dismiss" onClick={() => { setUndo(null); setTimeout(() => pasteBtn.current?.focus(), 0); }}>×</button>
        </div>
      )}
    </div>
  </>);
  return { buttons, panel };
}
