import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from 'react-redux'
import { applyEdit, demoWardrobe, type Edit } from './model'

const wardrobe = createSlice({
  name: 'wardrobe',
  initialState: demoWardrobe,
  reducers: {
    edit(state, action: PayloadAction<Edit>) {
      const result = applyEdit(state, action.payload)
      if (result.ok) return result.value
    },
  },
})

export const { edit } = wardrobe.actions
export const store = configureStore({ reducer: { wardrobe: wardrobe.reducer } })
type RootState = ReturnType<typeof store.getState>
export const useWardrobe = useSelector.withTypes<RootState>()
export const useWardrobeDispatch = useDispatch.withTypes<typeof store.dispatch>()
