// =======================================================
// User Bonds — Vue.js 2
// =======================================================

pageReady(function () {
  var userBonds = new Vue({
    el: '#pageApp',
    data: function () {
      return {
        labels: LABELS.general.bonds,
        currentUser: getSession() || {},
        bonds: [],
        tableState: { page: 1, search: '', perPage: 10, statusFilter: 'all' },
        bondForm: {
          isEdit: false, id: '',
          bondSerialNumber: '', bondSeriesFirst: '', bondSeriesSecond: '', bondComment: '',
          bondLabelDay: '', bondLabelMonth: '', bondLabelYear: '',
          bondLabelBankName: '', bondLabelBankLocation: '',
          bondOwnerName: '', userBondBeneficiaryId: ''
        },
        bondBusy: false,
        bondFormAutoDbId: '—',
        bondSeriesFirstList: [],
        bondSeriesSecondList: [],
        bondLocationsList: [],
        beneficiaryOptions: [],
        bengaliMonths: bengaliMonths,
        bengaliDays: bengaliDays,
        bengaliYears: bengaliYears,
        rejectFormBond: null,
        rejectFormReason: '',
        rejectFormReasonCustom: '',
        rejectReasons: ['নষ্ট হয়ে গেছে', 'ছিঁড়ে গেছে','হারিয়ে গেছে','উপহার দিয়েছি', 'বিক্রি করে দিয়েছি', 'অন্যান্য'],
        bondDetail: null,
        showBankDropdown: false,
        bankSearch: '',
        bondFormMessage: { text: '', type: '' },
        _continueSave: false,
        // CAMERA OCR START
        showCamera: false,
        flashOn: false,
        ocrConfidence: 0,
        ocrStatus: '',
        ocrLoaded: false,
        ocrWorker: null,
        ocrScanTimer: null,
        ocrStream: null,
        ocrWorkerReady: false
        // CAMERA OCR END
      };
    },
    mounted: function () {
      var self = this;
      var pre = document.getElementById('pre-app-loading');
      if (pre) pre.style.display = 'none';
      // Load reference data
      loadBondSeries(self, function (firstList, secondList) {
        self.bondSeriesFirstList = firstList;
        self.bondSeriesSecondList = secondList;
      });
      var self2 = this;
      db.collection(CURL.bondLabelLocation).orderBy('locationName').get()
        .then(function (snap) {
          self2.bondLocationsList = [];
          snap.forEach(function (doc) { self2.bondLocationsList.push(doc.data().locationName); });
        })
        .catch(function () {});
      self.loadBonds();
      self.loadBeneficiaries();
      document.addEventListener('click', self.handleOutsideClick);
    },
    beforeDestroy: function () {
      document.removeEventListener('click', this.handleOutsideClick);
    },
    watch: {
      'tableState.statusFilter': function () { this.tableState.page = 1; },
      'tableState.search': function () { this.tableState.page = 1; },
      'bondForm.bondSerialNumber': function (val) {
        this.bondForm.bondSerialNumber = val.replace(/\D/g, '');
      }
      // CAMERA OCR START
      // bondForm.bondSerialNumber watcher also handles confidence-based styling below
      // CAMERA OCR END
    },
    computed: {
      filteredBanks: function () {
        var q = (this.bankSearch || '').toLowerCase();
        return BANGLADESH_BANKS.filter(function (b) { return b.toLowerCase().indexOf(q) >= 0; });
      },
      filteredBonds: function () {
        var f = this.tableState.statusFilter;
        if (f === 'all') return this.bonds;
        var self = this;
        return this.bonds.filter(function (b) {
          if (f === 'active') return b.bondIsActive == 1;
          if (f === 'won') return b.bondIsGotPrize == 1 && b.bondIsActive == 0;
          if (f === 'rejected') return b.bondIsActive == 0 && b.bondRejectReason && b.bondIsGotPrize != 1;
          if (f === 'inactive') return b.bondIsActive == 0 && !b.bondRejectReason && b.bondIsGotPrize != 1;
          return true;
        });
      }
      // CAMERA OCR START
      // confidenceClass computed - removed, using ocrConfidence directly
      // CAMERA OCR END
    },
    methods: {
      toggleBankDropdown: function () {
        this.showBankDropdown = !this.showBankDropdown;
        if (this.showBankDropdown) this.bankSearch = '';
      },
      selectBank: function (bank) {
        this.bondForm.bondLabelBankName = bank;
        this.showBankDropdown = false;
        this.bankSearch = '';
      },
      handleOutsideClick: function (e) {
        var el = this.$refs.bankDropdown;
        if (el && !el.contains(e.target)) this.showBankDropdown = false;
      },
      showInfoModal: function () {
        var el = document.getElementById('infoModal');
        if (el) { var modal = new bootstrap.Modal(el); modal.show(); }
      },
      loadBonds: function () {
        var self = this;
        withLoading(db.collection(CURL.userBonds)
          .where('bondUserId', '==', self.currentUser.id).get(), 'বন্ড লোড হচ্ছে...')
          .then(function (snapshot) {
            self.bonds = [];
            snapshot.forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              self.bonds.push(d);
            });
            self.bonds.sort(function (a, b) {
              var da = new Date((a.bondInsertDate || '').replace(/(\d{2})-(\d{2})-(\d{4})/, '$2/$1/$3'));
              var db = new Date((b.bondInsertDate || '').replace(/(\d{2})-(\d{2})-(\d{4})/, '$2/$1/$3'));
              return db - da;
            });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      },
      loadBeneficiaries: function () {
        var self = this;
        db.collection(CURL.userBondBeneficiary)
          .where('userId', '==', self.currentUser.id)
          .get()
          .then(function (snapshot) {
            self.beneficiaryOptions = [];
            snapshot.forEach(function (doc) {
              var d = doc.data();
              d.id = doc.id;
              self.beneficiaryOptions.push(d);
            });
          })
          .catch(function (err) { console.error(err); });
      },
      showAddModal: function () {
        this._continueSave = false;
        this.bondFormMessage = { text: '', type: '' };
        var userName = this.currentUser.userFullName || this.currentUser.userName;
        var match = this.beneficiaryOptions.find(function (b) { return b.beneficiaryName === userName; });
        this.bondForm = {
          isEdit: false, id: '',
          bondSerialNumber: '', bondSeriesFirst: '', bondSeriesSecond: '', bondComment: '',
          bondLabelDay: '', bondLabelMonth: '', bondLabelYear: '',
          bondLabelBankName: '', bondLabelBankLocation: '',
          bondOwnerName: '', userBondBeneficiaryId: match ? match.id : ''
        };
        this.bondFormAutoDbId = '—';
        var el = document.getElementById('bondModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      onLocationChange: function () {
        var self = this;
        var loc = (self.bondForm.bondLabelBankLocation || '').trim();
        if (!loc) { self.bondFormAutoDbId = '—'; return; }
        var prefix = loc.substring(0, 3).toUpperCase();
        db.collection(CURL.userBonds)
          .where('bondDbId', '>=', prefix + '00000')
          .where('bondDbId', '<=', prefix + '99999')
          .orderBy('bondDbId', 'desc')
          .limit(1)
          .get()
          .then(function (snap) {
            if (snap.empty) {
              self.bondFormAutoDbId = prefix + '00001';
            } else {
              var last = snap.docs[0].data().bondDbId;
              var num = parseInt(last.substring(3)) + 1;
              self.bondFormAutoDbId = prefix + padNum(num, 5);
            }
          })
          .catch(function () { self.bondFormAutoDbId = prefix + '00001'; });
      },
      saveAndContinue: function () {
        this._continueSave = true;
        this.bondFormMessage = { text: '', type: '' };
        this.saveBond();
      },
      saveBond: function () {
        var self = this;
        if (!self.bondForm.bondSerialNumber || !self.bondForm.bondSeriesFirst || !self.bondForm.bondSeriesSecond) {
          if (self._continueSave) {
            self.bondFormMessage = { text: self.labels.fillAll, type: 'error' };
            self.bondBusy = false;
            return;
          }
          Swal.fire({ icon: 'warning', title: self.labels.fillAll, confirmButtonText: 'OK' }); return;
        }
        self.bondBusy = true;
        // Check duplicate serial number
        var dupQuery = db.collection(CURL.userBonds)
          .where('bondUserId', '==', self.currentUser.id)
          .where('bondSerialNumber', '==', self.bondForm.bondSerialNumber)
          .get();
        dupQuery.then(function (dupSnap) {
          var isDup = false;
          dupSnap.forEach(function (doc) {
            if (!self.bondForm.isEdit || doc.id !== self.bondForm.id) isDup = true;
          });
          if (isDup) {
            self.bondBusy = false;
            if (self._continueSave) {
              self.bondFormMessage = { text: self.labels.duplicateSerial, type: 'error' };
              return;
            }
            Swal.fire({ icon: 'warning', title: self.labels.duplicateSerial, confirmButtonText: 'OK' });
            return;
          }
          // continue saving
          self._doSaveBond();
        }).catch(function (err) {
          self.bondBusy = false;
          if (self._continueSave) {
            self.bondFormMessage = { text: 'Error: ' + err.message, type: 'error' };
            return;
          }
          alert('Error: ' + err.message);
        });
      },
      _doSaveBond: function () {
        var self = this;
        var dateStr = self.bondForm.bondLabelDay + ' ' + self.bondForm.bondLabelMonth + ' ' + self.bondForm.bondLabelYear;
        var combinedSeries = (self.bondForm.bondSeriesFirst + ' ' + self.bondForm.bondSeriesSecond).trim();
        // Look up beneficiary name
        var selectedBeneficiary = self.beneficiaryOptions.find(function (b) { return b.id === self.bondForm.userBondBeneficiaryId; });
        var ownerName = selectedBeneficiary ? selectedBeneficiary.beneficiaryName : (self.bondForm.isEdit ? self.bondForm.bondOwnerName : (self.currentUser.userFullName || self.currentUser.userName));
        var data = {
          bondSerialNumber: self.bondForm.bondSerialNumber, bondSerialNumberSequence: combinedSeries,
          bondLabelDay: self.bondForm.bondLabelDay, bondLabelMonth: self.bondForm.bondLabelMonth,
          bondLabelYear: self.bondForm.bondLabelYear, bondLabelDate: dateStr,
          bondLabelBankName: self.bondForm.bondLabelBankName, bondLabelBankLocation: self.bondForm.bondLabelBankLocation,
          bondComment: self.bondForm.bondComment || '',
          bondOwnerName: ownerName,
          userBondBeneficiaryId: self.bondForm.userBondBeneficiaryId || '',
          bondUpdateDate: getToday(), bondUpdateBy: self.currentUser.id
        };

        if (self.bondForm.isEdit) {
          withLoading(db.collection(CURL.userBonds).doc(self.bondForm.id).update(data))
            .then(function () {
              self.bondBusy = false; closeModal('bondModal'); self.loadBonds();
              self._continueSave = false;
              Swal.fire({ icon: 'success', title: self.labels.updated, confirmButtonText: 'OK' });
            })
            .catch(function (err) {
              self.bondBusy = false;
              if (self._continueSave) { self.bondFormMessage = { text: 'Error: ' + err.message, type: 'error' }; return; }
              alert('Error: ' + err.message);
            });
        } else {
          data.bondUserId = self.currentUser.id;
          data.bondDbId = self.bondFormAutoDbId;
          data.bondOwnerEmail = self.currentUser.userEmail || '';
          data.bondIsActive = 1; data.bondIsGotPrize = 0; data.bondDrawNumbersId = '';
          data.bondIsEncashThePrize = 0; data.bondCashEncashDate = '';
          var now = new Date();
          var h = now.getHours(), ampm = h >= 12 ? 'PM' : 'AM';
          h = h % 12 || 12;
          var dt = ('0'+now.getDate()).slice(-2) + '-' + ('0'+(now.getMonth()+1)).slice(-2) + '-' + now.getFullYear() + ' ' + h + ':' + ('0'+now.getMinutes()).slice(-2) + ' ' + ampm;
          data.bondInsertDate = dt; data.bondInsertBy = self.currentUser.id;

          var customId = self.bondForm.bondSerialNumber + '-' + Date.now();

          withLoading(db.collection(CURL.userBonds).doc(customId).set(data))
            .then(function () {
              self.loadBonds();
              if (self._continueSave) {
                self._continueSave = false;
                var savedDbId = self.bondFormAutoDbId;
                self.bondForm.bondSerialNumber = '';
                self.bondForm.bondSeriesFirst = '';
                self.bondForm.bondSeriesSecond = '';
                self.bondFormAutoDbId = '—';
                self.bondBusy = false;
                self.bondFormMessage = { text: 'বন্ড যোগ করা হয়েছে, নতুন আরেকটি বন্ড যুক্ত করুন', type: 'success' };
                self.$nextTick(function () {
                  var el = document.querySelector('#bondSerialInput');
                  if (el) el.focus();
                });
              } else {
                self.bondBusy = false; closeModal('bondModal');
                var isDbIdValid = self.bondFormAutoDbId && self.bondFormAutoDbId !== '—';
                var swalHtml = isDbIdValid
                  ? 'বন্ড Db ID: <br><strong style="font-size:1.8em;">' + self.bondFormAutoDbId + '</strong>'
                  : 'বন্ড নম্বর: <br><strong style="font-size:1.8em;">' + self.bondForm.bondSerialNumber + '</strong>';
                Swal.fire({
                  icon: 'success', title: self.labels.saved,
                  html: swalHtml,
                  confirmButtonText: 'OK', allowOutsideClick: false, allowEscapeKey: false
                });
              }
            })
            .catch(function (err) {
              self.bondBusy = false;
              if (self._continueSave) { self.bondFormMessage = { text: 'Error: ' + err.message, type: 'error' }; return; }
              alert('Error: ' + err.message);
            });
        }
      },
      editBond: function (bond) {
        this._continueSave = false;
        this.bondFormMessage = { text: '', type: '' };
        var parts = (bond.bondSerialNumberSequence || '').split(' ');
        this.bondForm = {
          isEdit: true, id: bond.id, bondSerialNumber: bond.bondSerialNumber,
          bondSeriesFirst: parts[0] || '', bondSeriesSecond: parts[1] || '',
          bondComment: bond.bondComment || '',
          bondLabelDay: bond.bondLabelDay, bondLabelMonth: bond.bondLabelMonth,
          bondLabelYear: bond.bondLabelYear, bondLabelBankName: bond.bondLabelBankName,
          bondLabelBankLocation: bond.bondLabelBankLocation,
          bondOwnerName: bond.bondOwnerName || '',
          userBondBeneficiaryId: bond.userBondBeneficiaryId || ''
        };
        this.bondFormAutoDbId = bond.bondDbId;
        var el = document.getElementById('bondModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      deleteBond: function (bond) {
        var self = this;
        Swal.fire({
          icon: 'warning', title: this.labels.confirmDelete + ' <br>' + this.labels.fieldBondNumber+': '+ bond.bondSerialNumber ,text: this.labels.confirmDeleteMessage,
          showCancelButton: true, confirmButtonColor: '#dc3545', confirmButtonText: this.labels.deleteButtonConfirmText,
          cancelButtonText: LABELS.default.cancel
        }).then(function (result) {
          if (result.isConfirmed) {
            withLoading(db.collection(CURL.userBonds).doc(bond.id).delete())
              .then(function () { self.loadBonds(); Swal.fire({ icon: 'success', title: 'ডিলিট করা হয়েছে', confirmButtonText: 'OK' }); })
              .catch(function (err) { alert('Error: ' + err.message); });
          }
        });
      },
      showDetail: function (bond) {
        this.bondDetail = bond;
        var el = document.getElementById('bondDetailModal');
        if (el) { var modal = new bootstrap.Modal(el); modal.show(); }
      },
      showRejectModal: function (bond) {
        this.rejectFormBond = bond;
        this.rejectFormReason = '';
        this.rejectFormReasonCustom = '';
        var el = document.getElementById('rejectModal');
        var modal = new bootstrap.Modal(el);
        modal.show();
      },
      confirmReject: function () {
        var self = this;
        var finalReason = self.rejectFormReason === 'অন্যান্য' ? self.rejectFormReasonCustom.trim() : self.rejectFormReason.trim();
        if (!finalReason) { alert('রিজেক্টের কারণ লিখুন'); return; }
        withLoading(db.collection(CURL.userBonds).doc(self.rejectFormBond.id).update({
          bondIsActive: 0, bondRejectReason: finalReason,
          bondUpdateDate: getToday(), bondUpdateBy: self.currentUser.id
        }))
          .then(function () {
            closeModal('rejectModal');
            self.loadBonds();
            Swal.fire({ icon: 'success', title: self.labels.successReject, confirmButtonText: 'OK' });
          })
          .catch(function (err) { alert('Error: ' + err.message); });
      },
      // ========== CAMERA OCR START ==========
      openCamera: function () {
        var self = this;
        if (typeof window === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          Swal.fire({ icon: 'error', title: 'ক্যামেরা সাপোর্ট করে না', text: 'এই ডিভাইসে ক্যামেরা কাজ করবে না।' });
          return;
        }
        self.showCamera = true;
        self.ocrStatus = 'ক্যামেরা চালু হচ্ছে...';
        self.ocrConfidence = 0;
        self.flashOn = false;
        // Load Tesseract lazily
        self._loadTesseract(function () {
          self._startCamera();
        });
      },
      closeCamera: function () {
        var self = this;
        self.showCamera = false;
        self.ocrStatus = '';
        self.ocrConfidence = 0;
        if (self.ocrScanTimer) { clearInterval(self.ocrScanTimer); self.ocrScanTimer = null; }
        if (self.ocrStream) {
          self.ocrStream.getTracks().forEach(function (t) { t.stop(); });
          self.ocrStream = null;
        }
        // Terminate OCR worker
        if (self.ocrWorker) {
          try { self.ocrWorker.terminate(); } catch (e) {}
          self.ocrWorker = null;
        }
        // Remove orange border if any
        var inp = self.$refs.serialInput;
        if (inp) { inp.style.borderColor = ''; inp.style.boxShadow = ''; }
      },
      confirmScan: function () {
        this.closeCamera();
      },
      cancelScan: function () {
        this.bondForm.bondSerialNumber = '';
        this.closeCamera();
      },
      _loadTesseract: function (callback) {
        var self = this;
        if (self.ocrLoaded) { callback(); return; }
        if (typeof Tesseract !== 'undefined') { self.ocrLoaded = true; callback(); return; }
        self.ocrStatus = 'OCR ইঞ্জিন লোড হচ্ছে (~5MB)...';
        var script = document.createElement('script');
        script.src = '../js/lib/tesseract.min.js';
        script.onload = function () {
          self.ocrLoaded = true;
          self.ocrStatus = 'OCR ইঞ্জিন প্রস্তুত...';
          // Verify Tesseract is available
          if (typeof Tesseract === 'undefined') {
            self.ocrStatus = 'OCR ইঞ্জিন লোড ব্যর্থ';
            Swal.fire({ icon: 'error', title: 'লোড ব্যর্থ', text: 'Tesseract.js পাওয়া যায়নি।' });
            return;
          }
          callback();
        };
        script.onerror = function () {
          self.ocrStatus = 'OCR ইঞ্জিন লোড ব্যর্থ';
          Swal.fire({ icon: 'error', title: 'লোড ব্যর্থ', text: 'Tesseract.js লোড করা যায়নি।' });
        };
        document.head.appendChild(script);
      },
      _startCamera: function () {
        var self = this;
        if (!self.showCamera) return;
        var constraints = {
          video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }
        };
        navigator.mediaDevices.getUserMedia(constraints)
          .then(function (stream) {
            self.ocrStream = stream;
            var video = document.getElementById('cameraVideo');
            if (video) {
              video.srcObject = stream;
              video.onloadedmetadata = function () {
                video.play();
                self.ocrStatus = 'স্ক্যান করা হচ্ছে...';
                self._startScanning();
              };
            }
          })
          .catch(function (err) {
            self.ocrStatus = 'ক্যামেরা অ্যাক্সেস ব্যর্থ';
            Swal.fire({ icon: 'error', title: 'ক্যামেরা অ্যাক্সেস নেই', text: err.message });
          });
      },
      _startScanning: function () {
        var self = this;
        if (self.ocrScanTimer) clearTimeout(self.ocrScanTimer);
        var noDetectCount = 0;
        var SCAN_INTERVAL = 1500;
        function doScan() {
          if (!self.showCamera) return;
          self._processFrame(function (detected, confidence) {
            if (detected) {
              self.bondForm.bondSerialNumber = detected;
              self.ocrConfidence = confidence;
              self.ocrStatus = 'পাওয়া গেছে: ' + detected + ' (' + (confidence >= 80 ? 'উচ্চ' : confidence >= 50 ? 'মধ্যম' : 'নিম্ন') + ' আত্মবিশ্বাস)';
              // Vibration feedback
              if (navigator.vibrate) navigator.vibrate(100);
              // Sound feedback
              self._playBeep();
              // Auto close if high confidence
              if (confidence >= 60) {
                setTimeout(function () { self.closeCamera(); }, 500);
              } else {
                // Orange border for low confidence
                var inp = self.$refs.serialInput;
                if (inp) { inp.style.borderColor = '#fd7e14'; inp.style.boxShadow = '0 0 0 0.2rem rgba(253,126,20,0.25)'; }
              }
              noDetectCount = 0;
            } else {
              noDetectCount++;
              if (noDetectCount > 10) {
                self.ocrStatus = 'নম্বর পাওয়া যাচ্ছে না? নম্বরটি আয়তক্ষেত্রের ভিতরে পরিষ্কারভাবে দেখান';
              }
            }
            // Schedule next scan
            self.ocrScanTimer = setTimeout(doScan, SCAN_INTERVAL);
          });
        }
        // Wait a bit for camera to warm up
        self.ocrScanTimer = setTimeout(doScan, 800);
      },
      _processFrame: function (callback) {
        var self = this;
        var video = document.getElementById('cameraVideo');
        var canvas = document.getElementById('cameraCanvas');
        if (!video || !canvas || !video.videoWidth) { callback(null, 0); return; }
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        // Crop the center area (the scan rectangle)
        var cropX = canvas.width * 0.25;
        var cropY = canvas.height * 0.41;
        var cropW = canvas.width * 0.5;
        var cropH = canvas.height * 0.18;
        var cropCanvas = document.createElement('canvas');
        cropCanvas.width = cropW;
        cropCanvas.height = cropH;
        var cropCtx = cropCanvas.getContext('2d');
        cropCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
        cropCanvas.toBlob(function (blob) {
          if (!blob) { callback(null, 0); return; }
          if (!self.ocrWorker) {
            self._createWorker(function () {
              if (!self.showCamera) { callback(null, 0); return; }
              self._doRecognize(blob, callback);
            });
            return;
          }
          self._doRecognize(blob, callback);
        }, 'image/png');
      },
      _createWorker: function (callback) {
        var self = this;
        if (self.ocrWorker) { callback(); return; }
        if (!self.showCamera) { return; }
        self.ocrStatus = 'OCR চালু হচ্ছে...';

        // --- APPROACH: Try with CDN paths first, fall back to local ---
        var tryCreate = function (useCdn) {
          var opts = {
            logger: function (m) { console.log('Tesseract:', m); }
          };
          if (!useCdn) {
            opts.workerPath = '/js/lib/tesseract-worker.min.js';
            opts.corePath = '/js/lib/tesseract-core.wasm';
            opts.langPath = '/js/lib/';
            opts.gzip = false;
          }
          Tesseract.createWorker('ben', 1, opts)
            .then(function (worker) {
              if (!self.showCamera) { worker.terminate(); return; }
              self.ocrWorker = worker;
              self.ocrStatus = 'স্ক্যান করা হচ্ছে...';
              self.ocrWorkerReady = true;
              callback();
            })
            .catch(function (err) {
              var msg = (err && (err.message || err)) || 'unknown';
              console.error('Tesseract error (cdn=' + useCdn + '):', err);
              if (!useCdn) {
                self.ocrStatus = 'লোকাল ব্যর্থ, CDN চেষ্টা...';
                tryCreate(true);
              } else {
                self.ocrStatus = 'OCR চালু ব্যর্থ: ' + msg.substring(0, 80);
              }
            });
        };

        // Try local first
        tryCreate(false);
      },
      _doRecognize: function (blob, callback) {
        var self = this;
        if (!self.ocrWorker) { callback(null, 0); return; }
        self.ocrWorker.recognize(blob).then(function (result) {
          var text = (result.data.text || '').trim();
          // Extract only digits (Bengali and English)
          var bengaliDigits = { '০':'0','১':'1','২':'2','৩':'3','৪':'4','৫':'5','৬':'6','৭':'7','৮':'8','৯':'9' };
          var englishDigits = '';
          for (var i = 0; i < text.length; i++) {
            var ch = text[i];
            if (ch >= '0' && ch <= '9') { englishDigits += ch; }
            else if (bengaliDigits[ch]) { englishDigits += bengaliDigits[ch]; }
          }
          var conf = result.data.confidence || 0;
          if (englishDigits.length >= 4) {
            callback(englishDigits, Math.round(conf));
          } else {
            callback(null, Math.round(conf));
          }
          // Worker kept alive for next frame
        }).catch(function () {
          callback(null, 0);
        });
      },
      _playBeep: function () {
        try {
          var actx = new (window.AudioContext || window.webkitAudioContext)();
          var osc = actx.createOscillator();
          var gain = actx.createGain();
          osc.connect(gain);
          gain.connect(actx.destination);
          osc.frequency.value = 1200;
          osc.type = 'sine';
          gain.gain.value = 0.3;
          osc.start(0);
          gain.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + 0.15);
          osc.stop(actx.currentTime + 0.15);
        } catch (e) {}
      },
      toggleFlash: function () {
        var self = this;
        if (!self.ocrStream) return;
        var track = self.ocrStream.getVideoTracks()[0];
        if (!track) return;
        var capabilities = track.getCapabilities && track.getCapabilities();
        if (!capabilities || !capabilities.torch) {
          self.ocrStatus = 'ফ্ল্যাশ সাপোর্ট করে না';
          return;
        }
        self.flashOn = !self.flashOn;
        track.applyConstraints({ advanced: [{ torch: self.flashOn }] }).catch(function () {
          self.ocrStatus = 'ফ্ল্যাশ পরিবর্তন ব্যর্থ';
        });
      }
      // ========== CAMERA OCR END ==========
    }
  });
});
