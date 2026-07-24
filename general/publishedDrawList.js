pageReady(function () {
  var publishedDrawList = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.general.publishedDrawList,
        draws: [],
        selectedDrawId: '',
        selectedDrawInfo: {},
        numbers: [],
        loaded: false,
        loadBusy: false,
        tableState: { page: 1, search: '', perPage: 25 }
      };
    },
    mounted: function () {
      var self = this;
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      withLoading(db.collection(CURL.drawMonthYear).get(), 'ড্র লোড হচ্ছে...')
        .then(function (snapshot) {
          var list = [];
          snapshot.forEach(function (doc) {
            var d = doc.data();
            d.id = doc.id;
            list.push(d);
          });
          list.sort(function (a, b) {
            var pa = (a.drawPublishDate || '').split('-');
            var pb = (b.drawPublishDate || '').split('-');
            var dateA = new Date(pa[2], pa[1] - 1, pa[0]);
            var dateB = new Date(pb[2], pb[1] - 1, pb[0]);
            return dateB - dateA;
          });
          self.draws = list;
        })
        .catch(function (err) { alert('Error: ' + err.message); });
    },
    methods: {
      showInfoModal: function () {
        var el = document.getElementById('infoModal');
        if (el) { var modal = new bootstrap.Modal(el); modal.show(); }
      },
      loadNumbers: function () {
        var self = this;
        if (!self.selectedDrawId) return;
        self.loadBusy = true;
        self.numbers = [];
        self.loaded = false;
        self.tableState.page = 1;
        self.tableState.search = '';

        var drawDoc = self.draws.find(function (d) { return d.id === self.selectedDrawId; });
        self.selectedDrawInfo = drawDoc || {};

        withLoading(
          db.collection(CURL.drawNumbers).where('drawMonthYearId', '==', self.selectedDrawId).get(),
          'নম্বর লোড হচ্ছে...'
        ).then(function (snap) {
          var items = [];
          snap.forEach(function (doc) {
            var n = doc.data();
            n.id = doc.id;
            n._drawNumber = self.selectedDrawInfo.drawNumber || '';
            n._drawMonth = self.selectedDrawInfo.drawMonth || '';
            n._drawYear = self.selectedDrawInfo.drawYear || '';
            n._drawPublishDate = self.selectedDrawInfo.drawPublishDate || '';
            n._drawIsValid = self.selectedDrawInfo.drawIsValid;
            items.push(n);
          });
          self.numbers = items;
          self.numbers.sort(function (a, b) { return (Number(b.drawAmount) || 0) - (Number(a.drawAmount) || 0); });
          self.loaded = true;
          self.loadBusy = false;
        }).catch(function (err) {
          self.loadBusy = false;
          alert('Error: ' + err.message);
        });
      },
      exportToExcel: function (tableId, fileName) {
        var table = document.getElementById(tableId);
        if (!table) return;
        var wb = XLSX.utils.table_to_book(table, { sheet: 'Sheet1' });
        XLSX.writeFile(wb, fileName + '.xlsx');
      }
    }
  });
});
