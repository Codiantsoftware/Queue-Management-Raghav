import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  currentBrand: 'Brand1',
  availableBrands: ['Brand1', 'Brand2', 'Brand3'],
};

const brandSlice = createSlice({
  name: 'brand',
  initialState,
  reducers: {
    setBrand: (state, action) => {
      if (state.availableBrands.includes(action.payload)) {
        state.currentBrand = action.payload;
      }
    },
  },
});

export const { setBrand } = brandSlice.actions;
export default brandSlice.reducer;
