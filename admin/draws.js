// =======================================================
// Admin Draws — Vue.js 2
// =======================================================

pageReady(function () {
  var adminDraws = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.admin.draws,
        draws: [],
        form: { isEdit: false, id: '', drawNumber: '', drawMonth: '', drawYear: '', drawPublishDate: '', drawExpireDate: '' },
        busy: false,
        bengaliMonths: bengaliMonths,
        bengaliYears: bengaliYears,
        tableState: { page: 1, search: '', perPage: 10 }
      };
    },
    mounted: function () {
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      this.loadDraws();
    },
    methods: {
      loadDraws: function () {
        var self = this;
        withLoading(db.collection(CURL.drawMonthYear).get(), 'ড্র লোড হচ্ছে...')
          .then(function (snapshot) {
            self.draws = [];
            var promises = [];
            snapshot.forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              d.drawNumberCount = 0;
              self.draws.push(d);
              promises.push(
                db.collection(CURL.drawNumbers).where('drawMonthYearId', '==', doc.id).get()
                  .then(function (ns) { d.drawNumberCount = ns.size; })
              );
            });
            return Promise.all(promises);
          })
          .then(function () {
            self.draws.sort(function (a, b) {
              var yearDiff = (b.drawYear || '0').localeCompare(a.drawYear || '0');
              if (yearDiff !== 0) return yearDiff;
              return (b.drawMonth || '').localeCompare(a.drawMonth || '');
            });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      },
      showAddModal: function () {
        this.form = { isEdit: false, id: '', drawNumber: '', drawMonth: '', drawYear: '', drawPublishDate: '', drawExpireDate: '' };
        var el = document.getElementById('drawModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      editDraw: function (draw) {
        this.form = {
          isEdit: true, id: draw.id,
          drawNumber: draw.drawNumber, drawMonth: draw.drawMonth, drawYear: draw.drawYear,
          drawPublishDate: getDateInput(draw.drawPublishDate), drawExpireDate: draw.drawExpireDate
        };
        var el = document.getElementById('drawModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      saveDraw: function () {
        var self = this;
        if (!self.form.drawNumber || !self.form.drawMonth || !self.form.drawYear || !self.form.drawPublishDate) {
          alert('সব ফিল্ড পূরণ করুন'); return;
        }
        self.busy = true;
        var publishDate = fromDateInput(self.form.drawPublishDate);
        var expireDate = addYears(publishDate, 2);
        var data = {
          drawNumber: self.form.drawNumber, drawMonth: self.form.drawMonth, drawYear: self.form.drawYear,
          drawPublishDate: publishDate, drawExpireDate: expireDate, drawIsValid: 1,
          drawInsertDate: getToday(), drawUpdateDate: getToday(),
          drawInsertBy: getSession().id, drawUpdateBy: getSession().id
        };

        if (self.form.isEdit) {
          withLoading(db.collection(CURL.drawMonthYear).doc(self.form.id).update(data))
            .then(function () {
              self.busy = false; closeModal('drawModal'); self.loadDraws();
              Swal.fire({ icon: 'success', title: self.labels.updated, confirmButtonText: 'OK' });
            })
            .catch(function (err) { self.busy = false; alert('Error: ' + err.message); });
        } else {
          db.collection(CURL.drawMonthYear)
            .where('drawMonth', '==', self.form.drawMonth)
            .where('drawYear', '==', self.form.drawYear)
            .get()
            .then(function (snap) {
              if (!snap.empty) { self.busy = false; alert(self.labels.exists); return; }
              return db.collection(CURL.drawMonthYear).add(data);
            })
            .then(function () {
              self.busy = false; closeModal('drawModal'); self.loadDraws();
              Swal.fire({ icon: 'success', title: self.labels.saved, confirmButtonText: 'OK' });
            })
            .catch(function (err) { self.busy = false; if (err) alert('Error: ' + err.message); });
        }
      },
      deleteDraw: function (draw) {
        if (!confirm('"' + draw.drawNumber + '" ' + this.labels.confirmDelete)) return;
        var self = this;
        db.collection(CURL.drawMonthYear).doc(draw.id).delete()
          .then(function () { return db.collection(CURL.drawNumbers).where('drawMonthYearId', '==', draw.id).get(); })
          .then(function (snap) {
            var batch = db.batch();
            snap.forEach(function (doc) { batch.delete(doc.ref); });
            return batch.commit();
          })
          .then(function () { self.loadDraws(); })
          .catch(function (err) { alert('Error: ' + err.message); });
      },
      addNumbers: function (draw) {
        window.location.href = 'draw-numbers.html?drawId=' + draw.id;
      }
    }
  });
});
