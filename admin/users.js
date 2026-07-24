// =======================================================
// Admin Users — Vue.js 2
// =======================================================

pageReady(function () {
  var adminUsers = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.admin.users,
        users: [],
        form: { isEdit: false, id: '', userFullName: '', userName: '', userEmail: '', userPassword: '', userIsAdmin: 0 },
        busy: false,
        tableState: { page: 1, search: '', perPage: 10 }
      };
    },
    mounted: function () {
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      this.loadUsers();
    },
    methods: {
      loadUsers: function () {
        var self = this;
        withLoading(db.collection(CURL.users).orderBy('userName').get(), 'ইউজার লোড হচ্ছে...')
          .then(function (snapshot) {
            self.users = [];
            snapshot.forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              d.regDate = d.insertDate || '-';
              self.users.push(d);
            });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      },
      showAddModal: function () {
        this.form = { isEdit: false, id: '', userFullName: '', userName: '', userEmail: '', userPassword: '', userIsAdmin: 0 };
        var el = document.getElementById('userModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      editUser: function (user) {
        this.form = {
          isEdit: true, id: user.id,
          userFullName: user.userFullName || '', userName: user.userName, userEmail: user.userEmail || '', userPassword: '', userIsAdmin: user.userIsAdmin ? 1 : 0
        };
        var el = document.getElementById('userModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      saveUser: function () {
        var self = this;
        if (!self.form.userFullName) { alert('ব্যবহারকারীর পুর্ণ নাম প্রয়োজন'); return; }
        if (!self.form.userName) { alert('ব্যবহারকারীর নাম (লগইন নাম) প্রয়োজন'); return; }
        if (self.form.userName.indexOf(' ') >= 0) { alert('ব্যবহারকারীর নামে স্পেস ব্যবহার করা যাবে না'); return; }
        self.busy = true;

        var dupQuery = db.collection(CURL.users).where('userName', '==', self.form.userName).get();
        dupQuery.then(function (dupSnap) {
          var isDup = false;
          dupSnap.forEach(function (doc) {
            if (!self.form.isEdit || doc.id !== self.form.id) isDup = true;
          });
          if (isDup) {
            self.busy = false;
            Swal.fire({ icon: 'warning', title: 'এই ইউজারনাম ইতিমধ্যে বিদ্যমান', confirmButtonText: 'OK' });
            return;
          }

          if (self.form.isEdit) {
          var updateData = { userFullName: self.form.userFullName, userName: self.form.userName, userEmail: self.form.userEmail, userIsAdmin: self.form.userIsAdmin === 1 };
          if (self.form.userPassword) updateData.userPassword = self.form.userPassword;
          withLoading(db.collection(CURL.users).doc(self.form.id).update(updateData))
            .then(function () {
              self.busy = false;
              closeModal('userModal');
              self.loadUsers();
              Swal.fire({ icon: 'success', title: self.labels.updated, confirmButtonText: 'OK' });
            })
            .catch(function (err) { self.busy = false; alert('Error: ' + err.message); });
        } else {
          var now = new Date();
          var h = now.getHours(), ampm = h >= 12 ? 'PM' : 'AM';
          h = h % 12 || 12;
          var insertDate = ('0'+now.getDate()).slice(-2) + '-' + ('0'+(now.getMonth()+1)).slice(-2) + '-' + now.getFullYear() + ' ' + h + ':' + ('0'+now.getMinutes()).slice(-2) + ' ' + ampm;
          var customId = self.form.userName.replace(/\s+/g, '') + '-' + Date.now();
          withLoading(db.collection(CURL.users).doc(customId).set({
            userFullName: self.form.userFullName, userName: self.form.userName, userPassword: self.form.userPassword, userEmail: self.form.userEmail || '', userIsAdmin: self.form.userIsAdmin === 1, insertDate: insertDate
          }))
            .then(function () {
              var user = getSession();
              db.collection(CURL.userBondBeneficiary).add({
                userId: customId,
                beneficiaryName: self.form.userFullName,
                isActive: 1,
                insertDate: insertDate,
                insertBy: user ? (user.userFullName || user.userName) : ''
              }).catch(function (err) { console.error('Beneficiary auto-create failed:', err); });
              self.busy = false;
              closeModal('userModal');
              self.loadUsers();
              Swal.fire({ icon: 'success', title: self.labels.saved, confirmButtonText: 'OK' });
            })
            .catch(function (err) { self.busy = false; alert('Error: ' + err.message); });
        }
        }).catch(function (err) { self.busy = false; alert('Error: ' + err.message); });
      },
      deleteUser: function (user) {
        if (!confirm('"' + (user.userFullName || user.userName) + '" ' + this.labels.confirmDelete)) return;
        var self = this;
        withLoading(db.collection(CURL.users).doc(user.id).delete())
          .then(function () { self.loadUsers(); })
          .catch(function (err) { alert('Error: ' + err.message); });
      }
    }
  });
});
