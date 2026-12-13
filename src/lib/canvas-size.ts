// The canvas reports its size here so keyboard shortcuts and zoom buttons can zoom
// around the visual centre without threading refs through the tree.
let size = { w: 1200, h: 800 };

export const setCanvasSize = (w: number, h: number) => {
  size = { w, h };
};

export const getCanvasSize = () => size;
