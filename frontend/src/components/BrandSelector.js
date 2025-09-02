import React from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { setBrand } from '../store/slices/brandSlice';

const BrandSelector = () => {
  const dispatch = useDispatch();
  const { currentBrand, availableBrands } = useSelector(state => state.brand);

  const handleBrandChange = (event) => {
    dispatch(setBrand(event.target.value));
  };

  return (
    <div className="brand-selector">
      <label htmlFor="brand-select" className="label">
        Select Brand:
      </label>
      <select
        id="brand-select"
        value={currentBrand}
        onChange={handleBrandChange}
        className="select"
      >
        {availableBrands.map(brand => (
          <option key={brand} value={brand}>
            {brand}
          </option>
        ))}
      </select>
    </div>
  );
};

export default BrandSelector;
