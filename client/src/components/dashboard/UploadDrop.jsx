import { useRef, useState } from 'react'

export default function UploadDrop({ onFile }) {
  const inputRef = useRef(null)
  const [drag, setDrag] = useState(false)
  const [preview, setPreview] = useState(null) // { url, name }

  const showPreview = (file) => {
    if (!file) return
    onFile?.(file)
    const r = new FileReader()
    r.onload = () => setPreview({ url: r.result, name: file.name })
    r.readAsDataURL(file)
  }

  return (
    <>
      <div
        className={`drop${drag ? ' drag' : ''}`}
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault()
          setDrag(true)
        }}
        onDragLeave={(e) => {
          e.preventDefault()
          setDrag(false)
        }}
        onDrop={(e) => {
          e.preventDefault()
          setDrag(false)
          showPreview(e.dataTransfer.files[0])
        }}
      >
        {preview ? (
          <div>
            <img src={preview.url} alt="Uploaded mockup preview" />
            <b>{preview.name}</b>
            <br />
            <span className="mono text-[.68rem] text-slate-dim">
              click to replace · deleted after processing
            </span>
          </div>
        ) : (
          <div>
            <div className="mb-2 text-[1.8rem]">🖼️</div>
            <b>Click to upload your mockup</b>
            <br />
            or drag &amp; drop · JPG / PNG · max 10MB
            <br />
            <span className="mono text-[.68rem] text-slate-dim">deleted after processing</span>
          </div>
        )}
      </div>

      <input
        type="file"
        ref={inputRef}
        accept="image/*"
        className="hidden"
        onChange={(e) => showPreview(e.target.files[0])}
      />
    </>
  )
}
