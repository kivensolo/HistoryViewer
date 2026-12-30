/**
 * 头像裁切几何（主进程 sharp 裁切与渲染端预览共用，保证所见即所得）。
 */
export interface CropAdjust {
  /** 裁切窗中心横向偏移（0~1，0.5 为居中） */
  x: number
  /** 裁切窗中心纵向偏移（0~1，0.5 为居中） */
  y: number
  /** 缩放：1 = 裁切窗取短边，越大画面越放大 */
  zoom: number
}

export interface CropRect {
  /** 裁切窗左上角（像素） */
  left: number
  top: number
  /** 裁切窗边长（像素） */
  size: number
}

const clamp = (v: number, lo: number, hi: number): number => Math.min(Math.max(v, lo), hi)

/** 由原图尺寸 + 裁切参数计算裁切窗（clamp 到图像范围内） */
export function computeCropRect(w: number, h: number, adjust: CropAdjust): CropRect {
  const z = clamp(adjust.zoom, 1, 3)
  const size = Math.max(1, Math.round(Math.min(w, h) / z))
  const cx = Math.round(clamp(adjust.x, 0, 1) * w)
  const cy = Math.round(clamp(adjust.y, 0, 1) * h)
  const left = clamp(cx - Math.floor(size / 2), 0, w - size)
  const top = clamp(cy - Math.floor(size / 2), 0, h - size)
  return { left, top, size }
}

/**
 * 打开裁切对话框时的初始参数：复刻 smartThumb 的默认裁切（立轴画像取顶部 4% 起），
 * 使「打开后直接保存」不会改变当前头像。
 */
export function defaultCropAdjust(w: number, h: number): CropAdjust {
  const ratio = w > 0 ? h / w : 1
  if (ratio >= 1.35 && h > w) {
    const size = Math.min(w, h)
    const top = Math.round(h * 0.04)
    return { x: 0.5, y: (top + size / 2) / h, zoom: 1 }
  }
  return { x: 0.5, y: 0.5, zoom: 1 }
}
