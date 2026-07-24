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
          backgroundColor: '#dc3545',
          borderRadius: { topLeft: 0, topRight: 0, bottomLeft: 4, bottomRight: 4 },
          order: 4
        },
        {
          label: 'বিজয়ী',
          data: chartData.won,
          backgroundColor: '#6f42c1',
          order: 3
        },
        {
          label: 'যাচাইকৃত',
          data: chartData.matched,
          backgroundColor: '#28a745',
          order: 2
        },
        {
          label: 'পেন্ডিং',
          data: chartData.pending,
          backgroundColor: '#fd7e14',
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
    }
  });
}

function destroyDrawChart() {
  if (drawChartInstance) {
    drawChartInstance.destroy();
    drawChartInstance = null;
  }
}