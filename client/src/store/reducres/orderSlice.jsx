import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  orders: [],
};

const orderSlice = createSlice({
  name: "Order",
  initialState,
  reducers: {
    loadOrders: (state, action) => {
      state.orders = Array.isArray(action.payload) ? action.payload : [];
    },
    prependOrder: (state, action) => {
      if (!action.payload) return;
      state.orders = [
        action.payload,
        ...state.orders.filter((o) => o._id !== action.payload._id),
      ];
    },
    updateOrderInStore: (state, action) => {
      if (!action.payload?._id) return;
      state.orders = state.orders.map((o) =>
        o._id === action.payload._id ? action.payload : o
      );
    },
  },
});

export default orderSlice.reducer;
export const { loadOrders, prependOrder, updateOrderInStore } = orderSlice.actions;
export const selectOrders = (state) => state?.orderReducer?.orders || [];