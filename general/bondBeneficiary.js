pageReady(function () {
  var generalBondBeneficiary = new Vue({
    el: '#pageApp',
    data: function () {
      var user = getSession();
      return {
        labels: LABELS.general.bondBeneficiary,
        items: [],
        currentUserId: user ? user.id : '',
        form: { isEdit: false, id: '', beneficiaryName: '', isActive: 1 },
        busy: false,
        tableState: { page: 1, search: '', perPage: 10 }
      };
    },
    mounted: function () {
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      this.loadItems();
    },
    methods: {
      loadItems: function () {
        var self = this;
        withLoading(db.collection(CURL.userBondBeneficiary)
          .where('userId', '==', self.currentUserId)
          .get(), 'Beneficiary লোড হচ্ছে...')
          .then(function (snapshot) {
            self.items = [];
            snapshot.forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              self.items.push(d);
            });
            self.items.sort(function (a, b) { return (a.beneficiaryName || '').localeCompare(b.beneficiaryName || ''); });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      },
      showAddModal: function () {
        this.form = { isEdit: false, id: '', beneficiaryName: '', isActive: 1 };
        var el = document.getElementById('itemModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      editItem: function (item) {
        this.form = {
          isEdit: true, id: item.id,
          beneficiaryName: item.beneficiaryName || '',
          isActive: item.isActive === 1 ? 1 : 0
        };
        var el = document.getElementById('itemModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      saveItem: function () {
        var self = this;
        if (!self.form.beneficiaryName) { alert('Beneficiary এর নাম প্রয়োজন'); return; }
        self.busy = true;

        var now = new Date();
        var h = now.getHours(), ampm = h >= 12 ? 'PM' : 'AM';
        h = h % 12 || 12;
        var dateStr = ('0'+now.getDate()).slice(-2) + '-' + ('0'+(now.getMonth()+1)).slice(-2) + '-' + now.getFullYear() + ' ' + h + ':' + ('0'+now.getMinutes()).slice(-2) + ' ' + ampm;
        var user = getSession();

        if (self.form.isEdit) {
          withLoading(db.collection(CURL.userBondBeneficiary).doc(self.form.id).update({
            beneficiaryName: self.form.beneficiaryName,
            isActive: self.form.isActive,
            updateDate: dateStr,
            updateBy: user ? (user.userFullName || user.userName) : ''
          }))
            .then(function () {
              self.busy = false;
              closeModal('itemModal');
              self.loadItems();
              Swal.fire({ icon: 'success', title: self.labels.updated, confirmButtonText: 'OK' });
            })
            .catch(function (err) { self.busy = false; alert('Error: ' + err.message); });
        } else {
          withLoading(db.collection(CURL.userBondBeneficiary).add({
            userId: self.currentUserId,
            beneficiaryName: self.form.beneficiaryName,
            isActive: self.form.isActive,
            insertDate: dateStr,
            insertBy: user ? (user.userFullName || user.userName) : ''
          }))
            .then(function () {
              self.busy = false;
              closeModal('itemModal');
              self.loadItems();
              Swal.fire({ icon: 'success', title: self.labels.saved, confirmButtonText: 'OK' });
            })
            .catch(function (err) { self.busy = false; alert('Error: ' + err.message); });
        }
      },
      deleteItem: function (item) {
        if (!confirm('"' + item.beneficiaryName + '" ' + this.labels.confirmDelete)) return;
        var self = this;
        withLoading(db.collection(CURL.userBondBeneficiary).doc(item.id).delete())
          .then(function () { self.loadItems(); })
          .catch(function (err) { alert('Error: ' + err.message); });
      }
    }
  });
});
