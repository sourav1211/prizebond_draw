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
          label: 'রিজেক্ট',
          data: chartData.inactive,
          backgroundColor: 'rgba(220, 53, 69, 0.55)',
          borderColor: '#dc3545',
          borderWidth: 1,
          borderRadius: { topLeft: 0, topRight: 0, bottomLeft: 4, bottomRight: 4 },
          order: 4
        },
        {
          label: 'বিজয়ী',
          data: chartData.won,
          backgroundColor: 'rgba(111, 66, 193, 1)',
          borderColor: '#6f42c1',
          borderWidth: 1,
          order: 3
        },
        {
          label: 'যাচাইকৃত',
          data: chartData.matched,
          backgroundColor: 'rgba(40, 167, 69, 1)',
          borderColor: '#28a745',
          borderWidth: 1,
          order: 2
        },
        {
          label: 'পেন্ডিং',
          data: chartData.pending,
          backgroundColor: 'rgba(253, 126, 20, 1)',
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
    plugins: [barLabelPlugin]
  });
}

function destroyDrawChart() {
  if (drawChartInstance) {
    drawChartInstance.destroy();
    drawChartInstance = null;
  }
}