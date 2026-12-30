import { useEffect, useRef, useState } from 'react'
import { Stage, Layer, Rect, Image as KonvaImage, Text, Group, Line, Circle, Transformer } from 'react-konva'
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../../../utils/canvasSerialization'
import { getFormatById } from '../../../data/dreamscape/formats'

// Safe CORS-aware image loader so PNG/PDF export never gets tainted
function useCrossOriginImage(src) {
  const [img, setImg] = useState(null)

  useEffect(() => {
    if (!src) {
      setImg(null)
      return
    }
    let active = true
    const image = new window.Image()
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      image.crossOrigin = 'anonymous'
    }
    image.onload = () => {
      if (active) setImg(image)
    }
    image.onerror = () => {
      if (!active) return
      // Fallback load without CORS only for display (not export)
      const fallback = new window.Image()
      fallback.onload = () => active && setImg(fallback)
      fallback.onerror = () => active && setImg(null)
      fallback.src = src
    }
    image.src = src
    return () => {
      active = false
    }
  }, [src])

  return img
}

function BackgroundLayer({ config, width = CANVAS_WIDTH, height = CANVAS_HEIGHT }) {
  const bg = config || { type: 'paper', color: '#F8F5ED', pattern: 'dots' }
  const elements = []

  if (bg.pattern === 'dots') {
    for (let x = 28; x < width; x += 36) {
      for (let y = 28; y < height; y += 36) {
        elements.push(<Circle key={`d-${x}-${y}`} x={x} y={y} radius={1.3} fill="rgba(33,61,98,0.12)" listening={false} />)
      }
    }
  } else if (bg.pattern === 'grid') {
    for (let x = 0; x <= width; x += 40) {
      elements.push(<Line key={`gx-${x}`} points={[x, 0, x, height]} stroke="rgba(33,61,98,0.08)" strokeWidth={1} listening={false} />)
    }
    for (let y = 0; y <= height; y += 40) {
      elements.push(<Line key={`gy-${y}`} points={[0, y, width, y]} stroke="rgba(33,61,98,0.08)" strokeWidth={1} listening={false} />)
    }
  } else if (bg.pattern === 'lines') {
    for (let y = 56; y < height; y += 36) {
      elements.push(<Line key={`ln-${y}`} points={[0, y, width, y]} stroke="rgba(33,61,98,0.11)" strokeWidth={1} listening={false} />)
    }
    elements.push(<Line key="margin" points={[86, 0, 86, height]} stroke="rgba(225,29,72,0.18)" strokeWidth={1.5} listening={false} />)
  } else if (bg.pattern === 'stars') {
    const pts = [
      [0.09, 0.11], [0.23, 0.18], [0.38, 0.09], [0.6, 0.12], [0.8, 0.15], [0.92, 0.1],
      [0.08, 0.39], [0.28, 0.36], [0.53, 0.3], [0.74, 0.4], [0.94, 0.36],
      [0.12, 0.7], [0.33, 0.78], [0.51, 0.74], [0.73, 0.84], [0.9, 0.68],
      [0.18, 0.9], [0.43, 0.92], [0.65, 0.89], [0.85, 0.91],
    ]
    pts.forEach(([px, py], i) => {
      elements.push(<Circle key={`st-${i}`} x={px * width} y={py * height} radius={i % 3 === 0 ? 2.5 : 1.5} fill="rgba(245,230,168,0.75)" listening={false} />)
    })
  }

  return (
    <Layer listening={false}>
      <Rect x={0} y={0} width={width} height={height} fill={bg.color || '#F8F5ED'} />
      {elements}
    </Layer>
  )
}

function ImageNode({ el, isSelected, onSelect, onChange, registerRef, readOnly }) {
  const img = useCrossOriginImage(el.content?.source)
  const frame = el.content?.frame || 'polaroid'
  const w = el.width
  const h = el.height
  const pad = frame === 'polaroid' ? 12 : frame === 'classic' || frame === 'taped' || frame === 'torn' ? 8 : 0
  const bottomPad = frame === 'polaroid' ? 44 : pad
  const imgW = Math.max(10, w - pad * 2)
  const imgH = Math.max(10, h - pad - bottomPad)

  // Compute cover crop inside Konva Image
  let crop = undefined
  if (img && img.width > 0 && img.height > 0) {
    const imgRatio = img.width / img.height
    const boxRatio = imgW / imgH
    if (imgRatio > boxRatio) {
      const cw = img.height * boxRatio
      crop = { x: (img.width - cw) / 2, y: 0, width: cw, height: img.height }
    } else {
      const ch = img.width / boxRatio
      crop = { x: 0, y: (img.height - ch) / 2, width: img.width, height: ch }
    }
  }

  return (
    <Group
      ref={(node) => registerRef(el.id, node)}
      x={el.position_x}
      y={el.position_y}
      width={w}
      height={h}
      rotation={el.rotation}
      opacity={el.content?.opacity ?? 1}
      draggable={!readOnly}
      onClick={(e) => { if (!readOnly) { e.cancelBubble = true; onSelect(el.id) } }}
      onTap={(e) => { if (!readOnly) { e.cancelBubble = true; onSelect(el.id) } }}
      onDragEnd={(e) => onChange(el.id, { position_x: e.target.x(), position_y: e.target.y() })}
      onTransformEnd={(e) => {
        const node = e.target
        const scaleX = node.scaleX()
        const scaleY = node.scaleY()
        node.scaleX(1)
        node.scaleY(1)
        onChange(el.id, {
          position_x: node.x(),
          position_y: node.y(),
          width: Math.max(60, w * scaleX),
          height: Math.max(60, h * scaleY),
          rotation: node.rotation(),
        })
      }}
    >
      {/* Frame background */}
      {frame !== 'none' && (
        <Rect
          width={w}
          height={h}
          fill="#FFFDF7"
          cornerRadius={frame === 'rounded' ? 18 : frame === 'torn' ? 4 : 3}
          stroke={frame === 'torn' ? '#E2DBC8' : 'rgba(33,61,98,0.12)'}
          strokeWidth={frame === 'torn' ? 2 : 1}
          dash={frame === 'torn' ? [8, 4] : undefined}
          shadowColor="rgba(33,61,98,0.22)"
          shadowBlur={isSelected ? 18 : 14}
          shadowOffsetY={6}
        />
      )}

      {/* Image */}
      {img ? (
        <KonvaImage
          x={pad}
          y={pad}
          width={imgW}
          height={imgH}
          image={img}
          crop={crop}
          cornerRadius={frame === 'rounded' ? 14 : 0}
        />
      ) : (
        <Rect x={pad} y={pad} width={imgW} height={imgH} fill="#EAE5D8" />
      )}

      {/* Polaroid caption */}
      {frame === 'polaroid' && el.content?.caption && (
        <Text
          x={10}
          y={h - 36}
          width={w - 20}
          text={el.content.caption}
          fontFamily="Caveat, cursive"
          fontSize={22}
          fill="#213D62"
          align="center"
          ellipsis
          wrap="none"
        />
      )}

      {/* Washi tape for taped frame */}
      {frame === 'taped' && (
        <Rect
          x={w / 2 - 42}
          y={-12}
          width={84}
          height={24}
          fill="rgba(245, 230, 168, 0.85)"
          rotation={-3}
          cornerRadius={2}
          stroke="rgba(33,61,98,0.12)"
          strokeWidth={0.8}
        />
      )}
    </Group>
  )
}

function TextOrNoteNode({ el, onSelect, onChange, onDoubleClickText, registerRef, readOnly }) {
  const isNote = el.element_type === 'note'
  const w = el.width
  const h = el.height
  const bgColor = el.content?.bgColor || (isNote ? '#F5E6A8' : 'transparent')
  const showBg = bgColor && bgColor !== 'transparent'

  return (
    <Group
      ref={(node) => registerRef(el.id, node)}
      x={el.position_x}
      y={el.position_y}
      width={w}
      height={h}
      rotation={el.rotation}
      opacity={el.content?.opacity ?? 1}
      draggable={!readOnly}
      onClick={(e) => { if (!readOnly) { e.cancelBubble = true; onSelect(el.id) } }}
      onTap={(e) => { if (!readOnly) { e.cancelBubble = true; onSelect(el.id) } }}
      onDblClick={() => !readOnly && onDoubleClickText?.(el)}
      onDblTap={() => !readOnly && onDoubleClickText?.(el)}
      onDragEnd={(e) => onChange(el.id, { position_x: e.target.x(), position_y: e.target.y() })}
      onTransformEnd={(e) => {
        const node = e.target
        const scaleX = node.scaleX()
        const scaleY = node.scaleY()
        node.scaleX(1)
        node.scaleY(1)
        onChange(el.id, {
          position_x: node.x(),
          position_y: node.y(),
          width: Math.max(80, w * scaleX),
          height: Math.max(40, h * scaleY),
          rotation: node.rotation(),
        })
      }}
    >
      {showBg && (
        <Rect
          width={w}
          height={h}
          fill={bgColor}
          cornerRadius={isNote ? 6 : 10}
          shadowColor="rgba(33,61,98,0.18)"
          shadowBlur={isNote ? 12 : 6}
          shadowOffsetY={isNote ? 5 : 2}
        />
      )}
      <Text
        x={showBg ? 16 : 4}
        y={showBg ? 16 : 4}
        width={Math.max(40, w - (showBg ? 32 : 8))}
        height={Math.max(24, h - (showBg ? 32 : 8))}
        text={el.content?.text || ''}
        fontFamily={el.content?.fontFamily || 'Patrick Hand'}
        fontSize={Number(el.content?.fontSize || 24)}
        fontStyle={el.content?.fontStyle || 'normal'}
        fill={el.content?.color || '#213D62'}
        align={el.content?.align || 'left'}
        verticalAlign={isNote ? 'middle' : 'top'}
        lineHeight={1.25}
      />
    </Group>
  )
}

function ChecklistNode({ el, onSelect, onChange, registerRef, readOnly }) {
  const w = el.width
  const h = el.height
  const title = el.content?.title || 'My Goals'
  const items = Array.isArray(el.content?.items) ? el.content.items : []
  const bgColor = el.content?.bgColor || '#FFFDF7'
  const color = el.content?.color || '#213D62'

  return (
    <Group
      ref={(node) => registerRef(el.id, node)}
      x={el.position_x}
      y={el.position_y}
      width={w}
      height={h}
      rotation={el.rotation}
      opacity={el.content?.opacity ?? 1}
      draggable={!readOnly}
      onClick={(e) => { if (!readOnly) { e.cancelBubble = true; onSelect(el.id) } }}
      onTap={(e) => { if (!readOnly) { e.cancelBubble = true; onSelect(el.id) } }}
      onDragEnd={(e) => onChange(el.id, { position_x: e.target.x(), position_y: e.target.y() })}
      onTransformEnd={(e) => {
        const node = e.target
        const scaleX = node.scaleX()
        const scaleY = node.scaleY()
        node.scaleX(1)
        node.scaleY(1)
        onChange(el.id, {
          position_x: node.x(),
          position_y: node.y(),
          width: Math.max(200, w * scaleX),
          height: Math.max(120, h * scaleY),
          rotation: node.rotation(),
        })
      }}
    >
      {/* Washi tape top accent */}
      <Rect
        x={w / 2 - 40}
        y={-11}
        width={80}
        height={22}
        fill="rgba(245, 230, 168, 0.85)"
        rotation={-2}
        cornerRadius={2}
      />
      {/* Card paper */}
      <Rect
        width={w}
        height={h}
        fill={bgColor}
        cornerRadius={12}
        stroke="rgba(33,61,98,0.14)"
        strokeWidth={1.2}
        shadowColor="rgba(33,61,98,0.18)"
        shadowBlur={14}
        shadowOffsetY={6}
      />
      {/* Title */}
      <Text
        x={18}
        y={16}
        width={w - 36}
        text={title}
        fontFamily="Fraunces, Georgia, serif"
        fontSize={20}
        fontStyle="bold"
        fill={color}
        ellipsis
        wrap="none"
      />
      <Line points={[18, 46, w - 18, 46]} stroke="rgba(33,61,98,0.14)" strokeWidth={1} />
      {/* Checklist items */}
      {items.map((item, idx) => {
        const y = 58 + idx * 32
        if (y > h - 22) return null
        return (
          <Group key={item.id || idx} x={18} y={y}>
            <Rect
              width={16}
              height={16}
              cornerRadius={4}
              fill={item.done ? '#6FBE4B' : 'transparent'}
              stroke={item.done ? '#6FBE4B' : 'rgba(33,61,98,0.45)'}
              strokeWidth={1.6}
            />
            {item.done && (
              <Text x={2} y={0} text="✓" fontSize={13} fill="#ffffff" fontStyle="bold" />
            )}
            <Text
              x={26}
              y={0}
              width={w - 64}
              text={item.text || ''}
              fontFamily="Patrick Hand, cursive"
              fontSize={17}
              fill={item.done ? 'rgba(48,52,59,0.5)' : '#30343B'}
              textDecoration={item.done ? 'line-through' : ''}
              ellipsis
              wrap="none"
            />
          </Group>
        )
      })}
    </Group>
  )
}

function StickerNode({ el, onSelect, onChange, registerRef, readOnly }) {
  const isTape = el.content?.kind === 'tape'
  const w = el.width
  const h = el.height

  return (
    <Group
      ref={(node) => registerRef(el.id, node)}
      x={el.position_x}
      y={el.position_y}
      width={w}
      height={h}
      rotation={el.rotation}
      opacity={el.content?.opacity ?? (isTape ? 0.85 : 1)}
      draggable={!readOnly}
      onClick={(e) => { if (!readOnly) { e.cancelBubble = true; onSelect(el.id) } }}
      onTap={(e) => { if (!readOnly) { e.cancelBubble = true; onSelect(el.id) } }}
      onDragEnd={(e) => onChange(el.id, { position_x: e.target.x(), position_y: e.target.y() })}
      onTransformEnd={(e) => {
        const node = e.target
        const scaleX = node.scaleX()
        const scaleY = node.scaleY()
        node.scaleX(1)
        node.scaleY(1)
        onChange(el.id, {
          position_x: node.x(),
          position_y: node.y(),
          width: Math.max(28, w * scaleX),
          height: Math.max(18, h * scaleY),
          rotation: node.rotation(),
        })
      }}
    >
      {isTape ? (
        <Rect
          width={w}
          height={h}
          fill={el.content?.color || '#F5E6A8'}
          cornerRadius={2}
          stroke="rgba(33,61,98,0.14)"
          strokeWidth={1}
          dash={[5, 3]}
          shadowColor="rgba(33,61,98,0.12)"
          shadowBlur={4}
          shadowOffsetY={2}
        />
      ) : (
        <Text
          width={w}
          height={h}
          text={el.content?.glyph || '✨'}
          fontSize={Math.min(w, h) * 0.82}
          fill={el.content?.color || '#213D62'}
          align="center"
          verticalAlign="middle"
        />
      )}
    </Group>
  )
}

export default function CanvasStage({
  stageRef,
  elements,
  backgroundConfig,
  formatId = 'desktop',
  selectedId,
  onSelect,
  onChangeElement,
  onDoubleClickText,
  readOnly = false,
}) {
  const fmt = getFormatById(formatId)
  const stageW = formatId === 'desktop' ? CANVAS_WIDTH : fmt.stageWidth
  const stageH = formatId === 'desktop' ? CANVAS_HEIGHT : fmt.stageHeight

  const wrapperRef = useRef(null)
  const trRef = useRef(null)
  const nodeRefs = useRef({})
  const [viewSize, setViewSize] = useState({ width: 900, height: 600 })
  const [zoom, setZoom] = useState(0.75)
  const [pan, setPan] = useState({ x: 40, y: 24 })

  const fitToScreen = (vw = viewSize.width, vh = viewSize.height) => {
    const nextZoom = Math.min((vw - 48) / stageW, (vh - 48) / stageH, 1.15)
    const clamped = Math.max(0.25, nextZoom)
    setZoom(clamped)
    setPan({
      x: Math.round((vw - stageW * clamped) / 2),
      y: Math.round((vh - stageH * clamped) / 2),
    })
  }

  useEffect(() => {
    const compute = () => {
      if (!wrapperRef.current) return
      const rect = wrapperRef.current.getBoundingClientRect()
      const vw = Math.max(320, rect.width)
      const vh = Math.max(240, rect.height)
      setViewSize({ width: vw, height: vh })
      fitToScreen(vw, vh)
    }
    compute()
    window.addEventListener('resize', compute)
    return () => window.removeEventListener('resize', compute)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageW, stageH])

  useEffect(() => {
    const tr = trRef.current
    if (!tr) return
    if (readOnly || !selectedId || !nodeRefs.current[selectedId]) {
      tr.nodes([])
      tr.getLayer()?.batchDraw()
      return
    }
    tr.nodes([nodeRefs.current[selectedId]])
    tr.getLayer()?.batchDraw()
  }, [selectedId, elements, readOnly])

  const registerRef = (id, node) => {
    if (node) nodeRefs.current[id] = node
    else delete nodeRefs.current[id]
  }

  const handleWheel = (e) => {
    e.evt.preventDefault()
    const stage = stageRef?.current
    if (!stage) return
    const oldScale = zoom
    const pointer = stage.getPointerPosition() || { x: viewSize.width / 2, y: viewSize.height / 2 }
    const mousePointTo = {
      x: (pointer.x - pan.x) / oldScale,
      y: (pointer.y - pan.y) / oldScale,
    }
    const direction = e.evt.deltaY > 0 ? -1 : 1
    const newScale = Math.min(2.5, Math.max(0.25, oldScale * (direction > 0 ? 1.08 : 0.92)))
    setZoom(newScale)
    setPan({
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    })
  }

  return (
    <div ref={wrapperRef} className="w-full h-full relative overflow-hidden bg-[#E9E4D8]">
      <Stage
        ref={stageRef}
        width={viewSize.width}
        height={viewSize.height}
        scaleX={zoom}
        scaleY={zoom}
        x={pan.x}
        y={pan.y}
        draggable={!readOnly}
        onDragEnd={(e) => {
          if (e.target === e.target.getStage()) {
            setPan({ x: e.target.x(), y: e.target.y() })
          }
        }}
        onWheel={handleWheel}
        onMouseDown={(e) => {
          if (!readOnly && e.target === e.target.getStage()) onSelect(null)
        }}
        onTouchStart={(e) => {
          if (!readOnly && e.target === e.target.getStage()) onSelect(null)
        }}
      >
        <BackgroundLayer config={backgroundConfig} width={stageW} height={stageH} />
        <Layer>
          {elements.map((el) => {
            if (el.element_type === 'image') {
              return (
                <ImageNode
                  key={el.id}
                  el={el}
                  isSelected={selectedId === el.id}
                  onSelect={onSelect}
                  onChange={onChangeElement}
                  registerRef={registerRef}
                  readOnly={readOnly}
                />
              )
            }
            if (el.element_type === 'checklist') {
              return (
                <ChecklistNode
                  key={el.id}
                  el={el}
                  onSelect={onSelect}
                  onChange={onChangeElement}
                  registerRef={registerRef}
                  readOnly={readOnly}
                />
              )
            }
            if (el.element_type === 'sticker') {
              return (
                <StickerNode
                  key={el.id}
                  el={el}
                  onSelect={onSelect}
                  onChange={onChangeElement}
                  registerRef={registerRef}
                  readOnly={readOnly}
                />
              )
            }
            return (
              <TextOrNoteNode
                key={el.id}
                el={el}
                onSelect={onSelect}
                onChange={onChangeElement}
                onDoubleClickText={onDoubleClickText}
                registerRef={registerRef}
                readOnly={readOnly}
              />
            )
          })}
          {/* Export Page Boundary Guide */}
          <Rect
            x={0}
            y={0}
            width={stageW}
            height={stageH}
            stroke="#213D62"
            strokeWidth={1.5 / zoom}
            dash={[8 / zoom, 6 / zoom]}
            listening={false}
          />
          {!readOnly && (
            <Transformer
              ref={trRef}
              rotateEnabled
              borderStroke="#213D62"
              anchorStroke="#213D62"
              anchorFill="#FFFDF7"
              anchorSize={10}
              anchorCornerRadius={3}
              boundBoxFunc={(oldBox, newBox) =>
                newBox.width < 28 || newBox.height < 20 ? oldBox : newBox
              }
            />
          )}
        </Layer>
      </Stage>

      {/* Zoom & Fit HUD */}
      <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-[#FFFDF7]/95 border border-[#213D62]/15 shadow-md text-[11px] font-bold text-[#213D62]">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.25, +(z - 0.12).toFixed(2)))}
          className="px-1.5 hover:text-[#6FBE4B]"
          title="Zoom out"
        >
          −
        </button>
        <span className="min-w-[40px] text-center">{Math.round(zoom * 100)}%</span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.12).toFixed(2)))}
          className="px-1.5 hover:text-[#6FBE4B]"
          title="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          onClick={() => fitToScreen()}
          className="pl-2 ml-1 border-l border-[#213D62]/15 hover:text-[#6FBE4B]"
          title="Fit page to screen"
        >
          Fit
        </button>
      </div>
    </div>
  )
}
