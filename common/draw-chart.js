/* ===== DRAW STACKED BAR CHART ===== */
/*
  Usage: call renderDrawChart(canvasId, chartData)
  chartData = {
    labels: ['৯৯তম', '১০০তম', ...],
    inactive: [n, n, ...],   // red
    pending:  [n, n, ...],   // orange
    matched:  [n, n, ...],   // green
    won:      [n, n, ...]    // purple
  }
*/

var drawChartInstance = null;
var drawBlinkTimer = null;

// Custom plugin to draw count labels on each bar segment
var barLabelPlugin = {
  id: 'barLabels',
  afterDatasetsDraw: function(chart) {
    var ctx = chart.ctx;
    ctx.save();
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var meta;
    for (var i = 0; i < chart.data.datasets.length; i++) {
      meta = chart.getDatasetMeta(i);
      meta.data.forEach(function(bar, index) {
        var value = chart.data.datasets[i].data[index];
        if (value > 0) {
          var barHeight = bar.height || (bar.base - bar.y);
          if (barHeight > 16) {
            ctx.fillStyle = '#fff';
            ctx.fillText(value, bar.x, (bar.y + bar.base) / 2);
          } else if (barHeight > 8) {
            ctx.fillStyle = '#333';
            ctx.font = 'bold 9px sans-serif';
            ctx.fillText(value, bar.x, (bar.y + bar.base) / 2);
            ctx.font = 'bold 11px sans-serif';
          }
        }
      });
    }
    ctx.restore();
  }
};

function renderDrawChart(canvasId, chartData) {
  var canvas = document.getElementById(canvasId);
  if (!canvas) return;
  var ctx = canvas.getContext('2d');

  if (drawChartInstance) {
    drawChartInstance.destroy();
    drawChartInstance = null;
  }
  if (drawBlinkTimer) { clearInterval(drawBlinkTimer); drawBlinkTimer = null; }

  if (!chartData || !chartData.labels || chartData.labels.length === 0) {
    canvas.style.display = 'none';
    var emptyEl = canvas.parentNode.querySelector('.draw-chart-empty');
    if (!emptyEl) {
      emptyEl = document.createElement('div');
      emptyEl.className = 'draw-chart-empty';
      emptyEl.textContent = 'ড্র তথ্য পাওয়া যায়নি';
      canvas.parentNode.appendChild(emptyEl);
    }
    return;
  }

  canvas.style.display = 'block';
  var emptyEl = canvas.parentNode.querySelector('.draw-chart-empty');
  if (emptyEl) emptyEl.remove();

  drawChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: chartData.labels,
      datasets: [
        {
          label: 'বিজয়ী',
          data: chartData.won,
          backgroundColor: 'rgba(111, 66, 193, 0.55)',
          borderColor: '#6f42c1',
          borderWidth: 1,
          order: 3
        },
        {
          label: 'যাচাইকৃত',
          data: chartData.matched,
          backgroundColor: 'rgba(40, 167, 69, 0.55)',
          borderColor: '#28a745',
          borderWidth: 1,
          order: 2
        },
        {
          label: 'পেন্ডিং',
          data: chartData.pending,
          backgroundColor: 'rgba(253, 126, 20, 0.55)',
          borderColor: '#fd7e14',
          borderWidth: 1,
          borderRadius: { topLeft: 4, topRight: 4, bottomLeft: 0, bottomRight: 0 },
          order: 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      aspectRatio: 2,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.dataset.label + ': ' + context.parsed.y;
            }
          }
        }
      },
      scales: {
        x: {
          stacked: true,
          grid: { display: false },
          ticks: { font: { size: 11 } }
        },
        y: {
          stacked: true,
          beginAtZero: true,
          ticks: { stepSize: 1, font: { size: 11 } },
          grid: { color: 'rgba(0,0,0,0.05)' }
        }
      }
    },
    plugins: [barLabelPlugin, {
      id: 'blinkFirstTick',
      afterDraw: function(chart) {
        var xScale = chart.scales.x;
        var tick = xScale.getTicks()[0];
        if (tick == null) return;
        var meta = chart.getDatasetMeta(0);
        if (!meta || !meta.data || !meta.data[tick]) return;
        var bar = meta.data[tick];
        var now = Date.now();
        var visible = Math.floor(now / 500) % 2 === 0;
        if (!visible) {
          var ctx = chart.ctx;
          ctx.save();
          ctx.fillStyle = '#dc3545';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          ctx.fillText(chart.data.labels[tick], bar.x, chart.chartArea.bottom + 6);
          ctx.restore();
        }
      }
    }]
  });

  drawBlinkTimer = setInterval(function () {
    if (drawChartInstance) drawChartInstance.update('none');
  }, 500);
}

function destroyDrawChart() {
  if (drawBlinkTimer) { clearInterval(drawBlinkTimer); drawBlinkTimer = null; }
  if (drawChartInstance) {
    drawChartInstance.destroy();
    drawChartInstance = null;
  }
}