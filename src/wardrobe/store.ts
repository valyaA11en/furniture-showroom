import { configureStore, createSlice, current, type PayloadAction } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from 'react-redux'
import { applyEdit, demoWardrobe, type Edit, type Wardrobe } from './model'
import { loadWardrobe } from './persistence'

type Session = { present: Wardrobe; history: Wardrobe[] }

export const initialLoad = loadWardrobe()
const initialState: Session = {
  present: initialLoad.kind === 'loaded' ? initialLoad.wardrobe : demoWardrobe,
  history: [],
}

const wardrobe = createSlice({
  name: 'wardrobe',
  initialState,
  reducers: {
    replace(state, action: PayloadAction<Wardrobe>) {
      const previous = current(state.present)
      if (JSON.stringify(previous) === JSON.stringify(action.payload)) return
      state.history = [...state.history.slice(-39), previous]
      state.present = action.payload
    },
    undo(state) {
      const previous = state.history.pop()
      if (previous) state.present = previous
    },
  },
})

export const { replace, undo } = wardrobe.actions
export const store = configureStore({ reducer: { wardrobe: wardrobe.reducer } })
type RootState = ReturnType<typeof store.getState>
type Dispatch = typeof store.dispatch
export const useWardrobe = useSelector.withTypes<RootState>()
export const useWardrobeDispatch = useDispatch.withTypes<Dispatch>()

export function applyWardrobeEdit(edit: Edit) {
  return (dispatch: Dispatch, getState: () => RootState) => {
    const present = getState().wardrobe.present
    const result = applyEdit(present, edit)
    if (!result.ok) return result.message
    if (result.value !== present) dispatch(replace(result.value))
  }
}
