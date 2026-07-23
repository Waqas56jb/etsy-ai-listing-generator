import { useCallback, useEffect, useRef, useState } from 'react'
import { adminApi } from '../lib/api.js'
import { useToast } from '../context/ToastContext.jsx'

/* PROMPTS.md §1 — the placeholders the server substitutes before each run */
const VARIABLES = [
  '{{product_type}}',
  '{{size}}',
  '{{material}}',
  '{{colors}}',
  '{{variants}}',
  '{{image_analysis}}',
]

export default function WorkflowTab() {
  const { toast, toastError } = useToast()
  const editor = useRef(null)

  const [prompt, setPrompt] = useState('')
  const [saved, setSaved] = useState('')
  const [model, setModel] = useState('gpt-4o')
  const [meta, setMeta] = useState(null)
  const [versions, setVersions] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [test, setTest] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [{ workflow }, { versions }] = await Promise.all([
        adminApi.workflow(),
        adminApi.workflowVersions(),
      ])
      setPrompt(workflow?.prompt_template || '')
      setSaved(workflow?.prompt_template || '')
      setModel(workflow?.model || 'gpt-4o')
      setMeta(workflow)
      setVersions(versions)
    } catch (e) {
      toastError(e)
    } finally {
      setLoading(false)
    }
  }, [toastError])

  useEffect(() => {
    load()
  }, [load])

  const dirty = prompt !== saved
  const missing = VARIABLES.filter((v) => !prompt.includes(v))

  const insertVar = (v) => {
    const ta = editor.current
    if (!ta) return
    const s = ta.selectionStart
    const e = ta.selectionEnd
    const next = prompt.slice(0, s) + v + prompt.slice(e)
    setPrompt(next)
    requestAnimationFrame(() => {
      ta.focus()
      ta.selectionStart = ta.selectionEnd = s + v.length
    })
  }

  const save = async () => {
    if (!prompt.trim()) return toastError('The workflow cannot be empty')
    setBusy(true)
    try {
      const { workflow } = await adminApi.saveWorkflow(prompt, model)
      setSaved(workflow.prompt_template)
      setMeta(workflow)
      toast('Workflow saved — live for the next generation')
      adminApi.workflowVersions().then(({ versions }) => setVersions(versions))
    } catch (e) {
      toastError(e)
    } finally {
      setBusy(false)
    }
  }

  const runTest = async () => {
    setBusy(true)
    setTest(null)
    try {
      const result = await adminApi.testWorkflow()
      setTest(result)
      toast(`Test generation complete — ${result.tokens} tokens`)
    } catch (e) {
      toastError(e)
    } finally {
      setBusy(false)
    }
  }

  const restore = async (id) => {
    if (!confirm('Restore this version? It becomes the live workflow immediately.')) return
    setBusy(true)
    try {
      await adminApi.restoreWorkflow(id)
      toast('Previous version restored')
      await load()
    } catch (e) {
      toastError(e)
    } finally {
      setBusy(false)
    }
  }

  const previous = versions.filter((v) => !v.active)

  return (
    <div>
      <div className="head">
        <div>
          <h1>Hidden workflow</h1>
          <p>Edit the AI instructions yourself — no developer needed. Runs server-side only.</p>
        </div>
        <span className="mono text-[.68rem] text-muted">
          {loading
            ? 'loading…'
            : `${versions.length} version${versions.length === 1 ? '' : 's'} · saved ${
                meta?.created_at
                  ? new Date(meta.created_at).toLocaleString()
                  : '—'
              }`}
        </span>
      </div>

      <div className="panel">
        <div className="wf-note">
          🔒 This prompt is stored in the database and executed on the server. Members never see it
          — not in the browser, page source, or API responses.
        </div>

        <p className="mb-2 text-[.82rem] text-muted">Click a variable to insert it at the cursor:</p>
        <div className="wf-vars">
          {VARIABLES.map((v) => (
            <code key={v} onClick={() => insertVar(v)}>
              {v}
            </code>
          ))}
        </div>

        {missing.length > 0 && (
          <div className="form-error">
            Missing {missing.length === 1 ? 'variable' : 'variables'}: {missing.join(', ')} — the
            server cannot fill what is not in the prompt.
          </div>
        )}

        <div className="field">
          <textarea
            ref={editor}
            className="wf-editor"
            value={prompt}
            spellCheck={false}
            onChange={(e) => setPrompt(e.target.value)}
            disabled={loading}
          />
          <div className="hint">
            {prompt.length.toLocaleString()} characters
            {dirty && <span className="font-semibold text-magenta"> · unsaved changes</span>}
          </div>
        </div>

        <div className="field max-w-[220px]">
          <label htmlFor="wf-model">Model</label>
          <select id="wf-model" value={model} onChange={(e) => setModel(e.target.value)}>
            <option value="gpt-4o">gpt-4o</option>
            <option value="gpt-4o-mini">gpt-4o-mini</option>
          </select>
          <div className="hint">Must support vision + JSON mode.</div>
        </div>

        <div className="flex flex-wrap gap-3">
          <button className="btn btn-magenta" onClick={save} disabled={busy || loading || !dirty}>
            {busy ? (
              <>
                <span className="spinner" /> Working…
              </>
            ) : (
              'Save workflow'
            )}
          </button>
          <button className="btn btn-ghost" onClick={runTest} disabled={busy || loading}>
            Run test generation
          </button>
          {dirty && (
            <button className="btn btn-ghost" onClick={() => setPrompt(saved)} disabled={busy}>
              Discard changes
            </button>
          )}
        </div>
      </div>

      {test && (
        <div className="panel">
          <h2>
            Test result <span className="badge active">not saved</span>
          </h2>
          {test.unfilled?.length > 0 && (
            <div className="form-error">
              These placeholders were never filled: {test.unfilled.join(', ')}
            </div>
          )}
          <TestField label={`Title · ${test.listing.title?.length ?? 0}/140`} value={test.listing.title} />
          <TestField label="Description" value={test.listing.description} pre />
          <TestField
            label={`Tags · ${Array.isArray(test.listing.tags) ? test.listing.tags.length : 0}`}
            value={Array.isArray(test.listing.tags) ? test.listing.tags.join(', ') : String(test.listing.tags)}
          />
          <TestField
            label={`Meta description · ${test.listing.meta_description?.length ?? 0}/158`}
            value={test.listing.meta_description}
          />
          <TestField label="Alt text" value={test.listing.alt_text} />
        </div>
      )}

      <div className="panel">
        <h2>Version history</h2>
        {loading ? (
          <div className="empty">
            <span className="spinner" /> Loading…
          </div>
        ) : !previous.length ? (
          <div className="empty">No previous versions yet — the first save creates one.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Saved</th>
                  <th>Model</th>
                  <th>Version</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {previous.map((v) => (
                  <tr key={v.id}>
                    <td className="mono text-[.78rem]">{new Date(v.created_at).toLocaleString()}</td>
                    <td>
                      <span className="badge monthly">{v.model}</span>
                    </td>
                    <td className="mono text-[.72rem] text-muted">{v.id.slice(0, 8)}</td>
                    <td>
                      <button className="btn btn-sm btn-ghost" onClick={() => restore(v.id)} disabled={busy}>
                        Restore
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

function TestField({ label, value, pre }) {
  return (
    <div className="mb-[14px] rounded-xl border border-line bg-paper p-[18px]">
      <div className="mb-[9px] font-mono text-[.68rem] uppercase tracking-[.1em] text-muted">
        {label}
      </div>
      <div className={`text-[.9rem] ${pre ? 'max-h-[220px] overflow-auto whitespace-pre-wrap' : ''}`}>
        {value || <span className="text-muted">— empty —</span>}
      </div>
    </div>
  )
}
