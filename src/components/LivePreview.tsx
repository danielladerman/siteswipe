interface LivePreviewProps {
  html: string
  title: string
}

export function LivePreview({ html, title }: LivePreviewProps) {
  return (
    <iframe
      srcDoc={html}
      title={title}
      sandbox="allow-scripts"
      className="w-full border-0 bg-white"
      style={{ height: '600px' }}
    />
  )
}
