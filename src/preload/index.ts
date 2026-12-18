import { contextBridge, ipcRenderer } from 'electron'
import type { HostApi } from '../shared/api'

const api: HostApi = {
  getPacks: () => ipcRenderer.invoke('packs:getAll'),
  getUserData: () => ipcRenderer.invoke('userData:get'),
  setUserData: (data) => ipcRenderer.invoke('userData:set', data),
  importPack: () => ipcRenderer.invoke('packs:import'),
  removePack: (packId) => ipcRenderer.invoke('packs:remove', packId),
  getPortraitMap: () => ipcRenderer.invoke('portraits:getMap'),
  fetchPortrait: (figureId, name, alts) => ipcRenderer.invoke('portraits:fetch', figureId, name, alts),
  fetchAllPortraits: (figures) => ipcRenderer.invoke('portraits:fetchAll', figures),
  recropPortrait: (figureId, adjust) => ipcRenderer.invoke('portraits:recrop', figureId, adjust),
  clearPortraits: () => ipcRenderer.invoke('portraits:clear'),
  getChinaGeoJson: () => ipcRenderer.invoke('geo:china'),
  getGeoOverlay: () => ipcRenderer.invoke('geo:overlay'),
  getAtlasList: () => ipcRenderer.invoke('geo:atlasList'),
  getAtlasImage: (dynastyId) => ipcRenderer.invoke('geo:atlas', dynastyId),
  getExternalTerritory: (dynastyId) => ipcRenderer.invoke('geo:territory', dynastyId),
  onPortraitProgress: (cb) => {
    const listener = (_e: unknown, p: { done: number; total: number; current: string }) => cb(p)
    ipcRenderer.on('portraits:progress', listener)
    return () => ipcRenderer.removeListener('portraits:progress', listener)
  },
  onPortraitsUpdated: (cb) => {
    const listener = (_e: unknown, p: { changed: number }) => cb(p)
    ipcRenderer.on('portraits:updated', listener)
    return () => ipcRenderer.removeListener('portraits:updated', listener)
  },
  getAiConfig: () => ipcRenderer.invoke('ai:getConfig'),
  setAiConfig: (baseUrl, model, apiKey) => ipcRenderer.invoke('ai:setConfig', baseUrl, model, apiKey),
  testAi: () => ipcRenderer.invoke('ai:test'),
  cancelAiGenerate: () => ipcRenderer.invoke('ai:cancel'),
  generateDataPack: (spec) => ipcRenderer.invoke('ai:generate', spec),
  onAiProgress: (cb) => {
    const listener = (_e: unknown, p: { step: string; detail: string; pct: number }) => cb(p)
    ipcRenderer.on('ai:progress', listener)
    return () => ipcRenderer.removeListener('ai:progress', listener)
  }
}

contextBridge.exposeInMainWorld('api', api)
