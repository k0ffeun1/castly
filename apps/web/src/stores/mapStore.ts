import { create } from 'zustand'

interface MapState {
  center: [number, number]  // [lng, lat]
  zoom: number
  activeLayer: 'public' | 'club' | 'private' | 'heatmap'
  selectedSpotId: string | null
  showForecast: boolean
  ghostMode: boolean
  setCenter: (center: [number, number]) => void
  setZoom: (zoom: number) => void
  setActiveLayer: (layer: MapState['activeLayer']) => void
  setSelectedSpot: (id: string | null) => void
  toggleForecast: () => void
  toggleGhostMode: () => void
}

export const useMapStore = create<MapState>((set) => ({
  center: [37.6, 55.75],  // Moscow by default
  zoom: 9,
  activeLayer: 'public',
  selectedSpotId: null,
  showForecast: true,
  ghostMode: false,

  setCenter: (center) => set({ center }),
  setZoom: (zoom) => set({ zoom }),
  setActiveLayer: (activeLayer) => set({ activeLayer }),
  setSelectedSpot: (selectedSpotId) => set({ selectedSpotId }),
  toggleForecast: () => set((s) => ({ showForecast: !s.showForecast })),
  toggleGhostMode: () => set((s) => ({ ghostMode: !s.ghostMode })),
}))
