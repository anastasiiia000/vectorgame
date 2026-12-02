(() => {
  'use strict';
  const STEP_X = 58, STEP_Y = 72, MARGIN_X = 40, MARGIN_Y = 40;
  function create(rows) {
    if (!Array.isArray(rows) || !rows.length) throw new Error('Для построения поля не переданы строки клеток.');
    const maxColumns = Math.max(...rows.map(row => row.length));
    const positions = [];
    let index = 0;
    rows.forEach((row, rowIndex) => row.forEach((cell, columnIndex) => {
      const visualColumn = rowIndex % 2 === 0 ? columnIndex : row.length - 1 - columnIndex;
      positions.push({ index, row: rowIndex, column: columnIndex, x: MARGIN_X + visualColumn * STEP_X, y: MARGIN_Y + rowIndex * STEP_Y, cell });
      index += 1;
    }));
    return { positions, width: MARGIN_X * 2 + (maxColumns - 1) * STEP_X, height: MARGIN_Y * 2 + (rows.length - 1) * STEP_Y };
  }
  window.VectorBoardLayout = { create };
})();