import { useEffect, useRef, useState } from 'react'
import { Loader2, ArrowLeft } from 'lucide-react'
import { fetchSharedVisionBoard } from '../../services/visionBoardService'
import CanvasStage from './editor/CanvasStage'

export default function SharedBoardViewer({ token, onExit }) {
  const stageRef = useRef(null)
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    let alive = true
    setLoading(true)
    fetchSharedVisionBoard(token)
      .then((res) => {
        if (!alive) return
        if (!res?.board) setNotFound(true)
        else setData(res)
        setLoading(false)
      })
      .catch(() => {
        if (alive) {
          setNotFound(true)
          setLoading(false)
        }
      })
    return () => { alive = false }
  }, [token])

  return (
    <div className="fixed inset-0 z-[9999] dreamscape-root flex flex-col">
      <div className="h-14 px-4 bg-[#FFFDF7] border-b border-[#213D62]/12 flex items-center justify-between">
        <button
          onClick={onExit}
          className="flex items-center gap-1.5 text-xs font-bold text-[#213D62] hover:text-[#6FBE4B]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Hub
        </button>
        {data?.board && (
          <div className="text-center">
            <h1 className="dreamscape-display text-sm sm:text-base font-bold text-[#213D62]">
              {data.board.title}
            </h1>
            <p className="text-[10px] text-[#30343B]/60">Shared by {data.board.owner_display_name}</p>
          </div>
        )}
        <span className="dreamscape-hand text-lg text-[#6FBE4B] font-bold">Dreamscape</span>
      </div>

      <div className="flex-1 flex items-center justify-center bg-[#EFEAE0]">
        {loading ? (
          <Loader2 className="w-8 h-8 animate-spin text-[#213D62]" />
        ) : notFound ? (
          <div className="dreamscape-paper-card rounded-3xl p-8 text-center max-w-sm space-y-3">
            <p className="text-4xl">🔒</p>
            <h2 className="dreamscape-display text-xl font-bold text-[#213D62]">
              This vision board isn’t available
            </h2>
            <p className="text-xs text-[#30343B]/70">
              The share link may have been revoked or made private by its creator.
            </p>
          </div>
        ) : (
          <CanvasStage
            stageRef={stageRef}
            elements={data.elements || []}
            backgroundConfig={data.board.background_config}
            readOnly
          />
        )}
      </div>
    </div>
  )
}
