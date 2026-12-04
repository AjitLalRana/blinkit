import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    allProducts: [],
    isLoading: true,
    error: null,
    activeSubCategory: "New Arrivals",
    isSubCategoryPinned: false,
    searchQuery: "",
    sortBy: "featured",
};

const productSlice = createSlice({
    name: "Products",
    initialState,
    reducers: {
        // Call this when your API request starts
        setLoading: (state) => {
            state.isLoading = true;
        },
        // Call this when data arrives successfully
        loadProducts: (state, action) => {
            state.allProducts = action.payload;
            state.isLoading = false;
            state.error = null;
        },
        // Call this if the API fails
        setProductError: (state, action) => {
            state.isLoading = false;
            state.error = action.payload;
        },
        setActiveSubCategory: (state, action) => {
            state.activeSubCategory = action.payload || "New Arrivals";
            state.isSubCategoryPinned = true;
        },
        setSearchQuery: (state, action) => {
            state.searchQuery = action.payload ?? "";
        },
        setSortBy: (state, action) => {
            state.sortBy = action.payload || "featured";
        },
        clearProductFilters: (state) => {
            state.activeSubCategory = "New Arrivals";
            state.isSubCategoryPinned = false;
            state.searchQuery = "";
            state.sortBy = "featured";
        },
    }
});

// Export the reducer for the store
export default productSlice.reducer;

// Export actions for use in dispatch
export const {
    loadProducts,
    setLoading,
    setProductError,
    setActiveSubCategory,
    setSearchQuery,
    setSortBy,
    clearProductFilters,
} = productSlice.actions;

// Selectors for easy access in components
export const selectAllProducts = (state) => state?.productReducer?.allProducts;
export const selectIsProductLoading = (state) => state?.productReducer?.isLoading;
export const selectActiveSubCategory = (state) =>
    state?.productReducer?.activeSubCategory || "New Arrivals";
export const selectIsSubCategoryPinned = (state) =>
    Boolean(state?.productReducer?.isSubCategoryPinned);
export const selectSearchQuery = (state) => state?.productReducer?.searchQuery || "";
export const selectSortBy = (state) => state?.productReducer?.sortBy || "featured";