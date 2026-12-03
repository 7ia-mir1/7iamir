/**
 * МОДУЛЬ МЕДИАТЕКИ, ОБЩЕЙ ПАПКИ И ПЛЕЕРА (media.js — Версия 5)
 * Граммофон (Музыка), Кот Баюн (Песни), Волшебное Зеркало (Клипы) и Кинотеатр.
 *
 * Возможности:
 * 1. Раздельные личные плейлисты и Общая папка по категориям: Музыка / Песни / Клипы.
 * 2. При добавлении ссылки пользователь выбирает:
 *    - «🌐 Себе и в Общую папку (для всех)» — попадает в личный список и в Общую папку на просмотр и скачивание ссылок;
 *    - «🔒 Только себе (лично)» — остаётся только в личном списке пользователя.
 * 3. В Общей папке все записи отсортированы строго по алфавиту (А → Я), есть поиск, фильтр по буквам,
 *    прослушивание/просмотр, кнопка «⬇ Себе» (в свой плейлист), «🔗 Ссылка» (копировать) и «💾 Скачать».
 * 4. Сортировка по алфавиту (🔤 А→Я), ручная очерёдность (⬆ / ⬇) и временное скрытие записей (👁 Вкл / 🙈 Скрыт).
 * 5. Встроенный просмотр YouTube внутри окна без перехода на внешний сайт + полноэкранный режим.
 */

(function (window) {
    const MEDIA_STORAGE_PREFIX = 'GORNITSA_MEDIA_LIBRARY_V5';
    const LEGACY_STORAGE_KEYS = ['GORNITSA_MEDIA_LIBRARY_V4', 'GORNITSA_MEDIA_LIBRARY_V3'];
    const BEGET_SERVER_BASE_URL = '';

    const SAMPLE_VIDEO_STREAMS = [
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoy.mp4',
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/WeAreGoingOnBullrun.mp4'
    ];

    const defaultLibrary = {
        gramophone: [
            { id: 'g_synth1', title: 'Вечер у камина — Тихая мелодия души', url: 'synth:romance', source: 'builtin', disabled: false },
            { id: 'g1', title: 'Мелодия для души (Инструментальная)', url: 'https://www.youtube.com/watch?v=zNHhr2Ozsgg', source: 'youtube', disabled: false },
            { id: 'g2', title: 'Музыкальный плейлист Горницы', url: 'https://www.youtube.com/watch?v=pHx15DoyfAk&list=PLuB_W_hxb8VkiaES755G6tgH_Ywwz7g4p', source: 'youtube', disabled: false },
            { id: 'g_synth2', title: 'Старинная шкатулка — Вальс Горницы', url: 'synth:waltz', source: 'builtin', disabled: false }
        ],
        bayun: [
            { id: 'b_synth1', title: 'Кот Баюн — Сказочные гусли и колыбельная', url: 'synth:gusli', source: 'builtin', disabled: false },
            { id: 'b2', title: 'Павел Кашин — На крыльях любви (Песня)', url: SAMPLE_VIDEO_STREAMS[0], fileHint: 'pavel-kashin-na-kryilyah-lyubvi_154847.mp4', source: 'server', disabled: false },
            { id: 'b1', title: 'Песни и баллады Кота Баюна', url: 'https://www.youtube.com/watch?v=pHx15DoyfAk&list=PLuB_W_hxb8VkiaES755G6tgH_Ywwz7g4p', source: 'youtube', disabled: false }
        ],
        mirror: [
            { id: 'm6', title: 'Музыкальный клип в Зеркале (YouTube в окне)', url: 'https://www.youtube.com/watch?v=zNHhr2Ozsgg', source: 'youtube', disabled: false },
            { id: 'm1', title: 'Сказочный видеоклип №1 — Живая картина в Зеркале', url: SAMPLE_VIDEO_STREAMS[0], fileHint: 'pavel-kashin-alisa_276919.mp4', source: 'server', disabled: false },
            { id: 'm2', title: 'Сказочный видеоклип №2 — Лесные просторы', url: SAMPLE_VIDEO_STREAMS[1], fileHint: 'pavel-kashin-baryishnya_265530.mp4', source: 'server', disabled: false },
            { id: 'm3', title: 'Сказочный видеоклип №3 — Праздник в Горнице', url: SAMPLE_VIDEO_STREAMS[2], fileHint: 'pavel-kashin-slepaya-lyubov_143321.mp4', source: 'server', disabled: false },
            { id: 'm4', title: 'Сказочный видеоклип №4 — Радость встречи', url: SAMPLE_VIDEO_STREAMS[3], fileHint: 'pavel-kashin-ya-budu-s-toboy_530172.mp4', source: 'server', disabled: false },
            { id: 'm5', title: 'Сказочный видеоклип №5 — Путешествие', url: SAMPLE_VIDEO_STREAMS[4], fileHint: 'irina-krug-zahodi-ko-mne-vo-sne_351528.mp4', source: 'server', disabled: false }
        ],
        cinema: [
            { id: 'c0', title: 'Кинокартина в Иллюзионе — Сеанс №1', url: SAMPLE_VIDEO_STREAMS[1], source: 'server', disabled: false },
            { id: 'c1', title: 'Киносеанс в Иллюзионе — Сеанс №2 (YouTube в окне)', url: 'https://www.youtube.com/watch?v=pHx15DoyfAk', source: 'youtube', disabled: false }
        ]
    };

    const CATEGORY_META = {
        gramophone: {
            title: '📻 Старинный граммофон — Музыка',
            shortTitle: '📻 Граммофон (Музыка)',
            folderLabel: '📻 Музыка',
            subtitle: 'Инструментальные мелодии для души в Горнице'
        },
        bayun: {
            title: '🐈 Кот Баюн — Песни и баллады',
            shortTitle: '🐈 Кот Баюн (Песни)',
            folderLabel: '🐈 Песни',
            subtitle: 'Мудрые песни, баллады и колыбельные в Горнице'
        },
        mirror: {
            title: '🪞 Волшебное зеркало — Видеоклипы',
            shortTitle: '🪞 Зеркало (Клипы)',
            folderLabel: '🪞 Клипы',
            subtitle: 'Музыкальные видеоклипы в Горнице (в окне и на весь экран)'
        },
        cinema: {
            title: '🎬 Иллюзионъ — Кинотеатр',
            shortTitle: '🎬 Кинотеатр (Фильмы)',
            folderLabel: '🎬 Кино',
            subtitle: 'Поучительные фильмы о любви, семье и характерах'
        }
    };

    const SHARED_FOLDER_CATEGORIES = ['gramophone', 'bayun', 'mirror'];

    function compareByAlphabet(a, b) {
        const titleA = String((a && a.title) || '').trim();
        const titleB = String((b && b.title) || '').trim();
        return titleA.localeCompare(titleB, 'ru', { sensitivity: 'base', numeric: true });
    }

    function isAdminEnvironment() {
        try {
            return /admin\.html/i.test(window.location.pathname || '');
        } catch (e) {
            return false;
        }
    }

    function getUserStorageKey() {
        try {
            const uid = localStorage.getItem('GORNITSA_USER_ID');
            if (uid && String(uid).trim()) {
                return `${MEDIA_STORAGE_PREFIX}_${String(uid).trim()}`;
            }
        } catch (e) {}
        return MEDIA_STORAGE_PREFIX;
    }

    // Хранилище IndexedDB для загруженных с компьютера файлов (.mp3 / .mp4)
    const LocalFileStore = {
        dbName: 'GornitsaMediaFilesDB',
        storeName: 'files',
        dbPromise: null,

        open: function () {
            if (this.dbPromise) return this.dbPromise;
            this.dbPromise = new Promise((resolve) => {
                if (!window.indexedDB) return resolve(null);
                const req = indexedDB.open(this.dbName, 1);
                req.onupgradeneeded = (e) => {
                    const db = e.target.result;
                    if (!db.objectStoreNames.contains(this.storeName)) {
                        db.createObjectStore(this.storeName);
                    }
                };
                req.onsuccess = (e) => resolve(e.target.result);
                req.onerror = () => resolve(null);
            });
            return this.dbPromise;
        },

        saveFile: async function (id, fileBlob) {
            const db = await this.open();
            if (!db) return false;
            return new Promise((resolve) => {
                const tx = db.transaction(this.storeName, 'readwrite');
                tx.objectStore(this.storeName).put(fileBlob, id);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
            });
        },

        getFileUrl: async function (id) {
            const db = await this.open();
            if (!db) return null;
            return new Promise((resolve) => {
                const tx = db.transaction(this.storeName, 'readonly');
                const req = tx.objectStore(this.storeName).get(id);
                req.onsuccess = () => {
                    if (req.result) {
                        resolve(URL.createObjectURL(req.result));
                    } else {
                        resolve(null);
                    }
                };
                req.onerror = () => resolve(null);
            });
        },

        deleteFile: async function (id) {
            const db = await this.open();
            if (!db) return;
            const tx = db.transaction(this.storeName, 'readwrite');
            tx.objectStore(this.storeName).delete(id);
        }
    };

    const FairyTaleSynth = {
        ctx: null,
        timer: null,
        isPlaying: false,
        step: 0,
        volume: 0.8,

        setVolume: function (vol0to1) {
            this.volume = Math.max(0, Math.min(1, Number(vol0to1)));
        },

        play: function (mode, vol0to1) {
            this.stop();
            if (typeof vol0to1 === 'number') this.setVolume(vol0to1);
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();
            this.isPlaying = true;
            this.step = 0;

            const melodies = {
                waltz:   [293.66, 349.23, 440.00, 349.23, 440.00, 349.23, 329.63, 392.00, 523.25, 392.00, 493.88, 392.00, 293.66, 349.23, 440.00, 587.33, 523.25, 440.00],
                romance: [220.00, 261.63, 329.63, 440.00, 392.00, 329.63, 293.66, 349.23, 440.00, 392.00, 329.63, 246.94],
                gusli:   [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 440.00, 392.00, 329.63, 293.66, 329.63, 392.00]
            };
            const notes = melodies[mode] || melodies.waltz;
            const tempoMs = mode === 'gusli' ? 380 : 480;

            const playNextNote = () => {
                if (!this.isPlaying || !this.ctx) return;
                const freq = notes[this.step % notes.length];
                const now = this.ctx.currentTime;
                const peakGain = Math.max(0.0005, 0.22 * this.volume);

                if (this.volume > 0.005) {
                    const osc = this.ctx.createOscillator();
                    const gain = this.ctx.createGain();

                    osc.type = mode === 'gusli' ? 'triangle' : 'sine';
                    osc.frequency.setValueAtTime(freq, now);

                    gain.gain.setValueAtTime(0.0005, now);
                    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.04);
                    gain.gain.exponentialRampToValueAtTime(0.0005, now + (tempoMs / 1000) * 1.4);

                    osc.connect(gain);
                    gain.connect(this.ctx.destination);

                    osc.start(now);
                    osc.stop(now + (tempoMs / 1000) * 1.45);
                }

                this.step++;
                this.timer = setTimeout(playNextNote, tempoMs);
            };

            playNextNote();
        },

        stop: function () {
            this.isPlaying = false;
            if (this.timer) {
                clearTimeout(this.timer);
                this.timer = null;
            }
            if (this.ctx) {
                try { this.ctx.close(); } catch (e) {}
                this.ctx = null;
            }
        }
    };

    const GornitsaMedia = {
        library: null,
        sharedLibrary: { gramophone: [], bayun: [], mirror: [], cinema: [] },
        volumes: { gramophone: 80, bayun: 80, mirror: 85, cinema: 90 },
        apiSyncReady: false,
        apiSyncPromise: null,
        activeCategory: 'mirror',
        activeIndex: 0,
        activeSharedOverrideItem: null,
        modalTab: 'my', // 'my' | 'shared'
        sharedFolderCat: 'mirror', // 'gramophone' | 'bayun' | 'mirror'
        sharedSearchQuery: '',
        sharedLetterFilter: 'ALL',
        modalSettingsOpen: true,
        isModalFullscreen: false,
        bgCategory: null,
        bgIndex: 0,
        bgSettingsOpen: false,
        blobUrlCache: {},

        init: function () {
            const storageKey = getUserStorageKey();
            try {
                let raw = localStorage.getItem(storageKey);
                if (!raw) {
                    for (const legacyKey of LEGACY_STORAGE_KEYS) {
                        raw = localStorage.getItem(legacyKey);
                        if (raw) break;
                    }
                }
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed.library) {
                        this.library = Object.assign({}, JSON.parse(JSON.stringify(defaultLibrary)), parsed.library);
                        this.volumes = Object.assign({ gramophone: 80, bayun: 80, mirror: 85, cinema: 90 }, parsed.volumes || {});
                    } else {
                        this.library = Object.assign({}, JSON.parse(JSON.stringify(defaultLibrary)), parsed);
                    }
                } else {
                    this.library = JSON.parse(JSON.stringify(defaultLibrary));
                }

                for (const cat of Object.keys(this.library)) {
                    if (Array.isArray(this.library[cat])) {
                        this.library[cat].forEach(item => {
                            if (typeof item.disabled !== 'boolean') item.disabled = false;
                        });
                    }
                }
                this.save();
            } catch (e) {
                this.library = JSON.parse(JSON.stringify(defaultLibrary));
            }
            this.apiSyncPromise = this.syncFromApi();
            return this.library;
        },

        showToast: function (message, isError) {
            let toast = document.getElementById('gornitsaMediaToast');
            if (!toast) {
                toast = document.createElement('div');
                toast.id = 'gornitsaMediaToast';
                toast.style.cssText = `
                    position: fixed; bottom: 24px; right: 24px; z-index: 12000;
                    max-width: min(420px, 90vw); padding: 11px 16px;
                    border-radius: 10px; font-family: 'Georgia', serif;
                    font-size: 13.5px; font-weight: bold;
                    box-shadow: 0 10px 30px rgba(0,0,0,0.85);
                    transition: opacity 0.25s ease;
                `;
                document.body.appendChild(toast);
            }
            toast.style.background = isError ? '#691208' : '#164a24';
            toast.style.color = '#fffdf7';
            toast.style.border = isError ? '2px solid #ff8a80' : '2px solid #50fa7b';
            toast.textContent = message;
            toast.style.opacity = '1';

            if (this._toastTimer) clearTimeout(this._toastTimer);
            this._toastTimer = setTimeout(() => {
                if (toast) toast.style.opacity = '0';
            }, 3400);
        },

        syncFromApi: async function () {
            try {
                const response = await fetch('/api/media', {
                    cache: 'no-store',
                    credentials: 'same-origin'
                });
                if (!response.ok) throw new Error('API media unavailable');
                const data = await response.json();
                const remoteItems = Array.isArray(data.items) ? data.items : [];

                const remoteByCategory = { gramophone: [], bayun: [], mirror: [], cinema: [] };
                for (const remote of remoteItems) {
                    if (!remoteByCategory[remote.category]) remoteByCategory[remote.category] = [];
                    remoteByCategory[remote.category].push({
                        id: remote.id,
                        _apiId: remote.id,
                        title: remote.title,
                        url: remote.url,
                        source: remote.source,
                        disabled: Boolean(remote.disabled),
                        position: Number(remote.position) || 0
                    });
                }

                // Общая папка — всегда сортируется строго по алфавиту для удобного поиска и скачивания
                for (const category of Object.keys(remoteByCategory)) {
                    const activeShared = remoteByCategory[category]
                        .filter(item => isAdminEnvironment() || !item.disabled)
                        .sort(compareByAlphabet);
                    this.sharedLibrary[category] = activeShared;
                }

                // В админке (admin.html) library отражает серверную базу, как и раньше
                if (isAdminEnvironment()) {
                    for (const category of Object.keys(remoteByCategory)) {
                        const localItems = (this.library[category] || []).filter(item =>
                            item.url && item.url.startsWith('indexeddb:')
                        );
                        const remote = remoteByCategory[category].sort((a, b) =>
                            (a.position - b.position) || compareByAlphabet(a, b)
                        );
                        this.library[category] = remote.concat(localItems);
                    }
                    this.save();
                }

                this.apiSyncReady = true;
                if (document.getElementById('gornitsaMediaModal') && this.modalTab === 'shared') {
                    this.renderModalPlaylistOnly();
                }
            } catch (error) {
                this.apiSyncReady = true;
                console.warn('Не удалось загрузить общую медиатеку:', error);
            }
        },

        saveApiItem: async function (category, item, silent) {
            if (!item || !item.url || item.url.startsWith('indexeddb:') || item.source === 'builtin') {
                return { ok: false, reason: 'local_only' };
            }
            try {
                const response = await fetch('/api/media', {
                    method: 'POST',
                    headers: { 'content-type': 'application/json' },
                    credentials: 'same-origin',
                    body: JSON.stringify({
                        id: item._apiId || item.id,
                        category,
                        title: item.title,
                        url: item.url,
                        source: item.source,
                        disabled: Boolean(item.disabled),
                        position: (this.library[category] || []).indexOf(item)
                    })
                });
                if (!response.ok) {
                    const errData = await response.json().catch(() => ({}));
                    throw new Error(errData.error || `HTTP ${response.status}`);
                }
                const data = await response.json();
                if (data.item) {
                    item._apiId = data.item.id;
                    item.shared = true;
                    this.save();
                }
                await this.syncFromApi();
                return { ok: true };
            } catch (error) {
                console.error('Ошибка отправки в Общую папку:', error);
                if (!silent) {
                    this.showToast(
                        'В личный список добавлено! В Общую папку не сохранилось: ' + (error.message || 'войдите в аккаунт'),
                        true
                    );
                }
                return { ok: false, error: error.message };
            }
        },

        updateApiItem: async function (item) {
            if (!item || !item._apiId || !isAdminEnvironment()) return;
            try {
                await fetch('/api/media', {
                    method: 'PUT',
                    headers: { 'content-type': 'application/json' },
                    credentials: 'same-origin',
                    body: JSON.stringify(item)
                });
            } catch (error) {
                console.error('Не удалось обновить медиафайл:', error);
            }
        },

        deleteApiItem: async function (item) {
            if (!item || !item._apiId || !isAdminEnvironment()) return;
            try {
                await fetch('/api/media?id=' + encodeURIComponent(item._apiId), {
                    method: 'DELETE',
                    credentials: 'same-origin'
                });
            } catch (error) {
                console.error('Не удалось удалить медиафайл:', error);
            }
        },

        syncCategoryOrderToApi: async function (category) {
            if (!isAdminEnvironment()) return;
            const list = this.library[category] || [];
            for (let position = 0; position < list.length; position++) {
                const item = list[position];
                if (item._apiId) {
                    await this.updateApiItem({
                        id: item._apiId,
                        category,
                        title: item.title,
                        url: item.url,
                        source: item.source,
                        disabled: Boolean(item.disabled),
                        position
                    });
                }
            }
        },

        save: function () {
            try {
                localStorage.setItem(getUserStorageKey(), JSON.stringify({
                    library: this.library,
                    volumes: this.volumes
                }));
                window.dispatchEvent(new CustomEvent('gornitsaMediaUpdated'));
            } catch (e) {
                console.error('Ошибка сохранения медиатеки:', e);
            }
        },

        getVolume: function (category) {
            const v = this.volumes[category];
            return typeof v === 'number' ? v : 80;
        },

        setVolume: function (category, vol0to100) {
            const v = Math.max(0, Math.min(100, Math.round(Number(vol0to100) || 0)));
            this.volumes[category] = v;
            this.save();

            const norm = v / 100;
            FairyTaleSynth.setVolume(norm);

            document.querySelectorAll('#gornitsaMediaModal video, #gornitsaMediaModal audio, #gornitsaBgMusicBar audio, #gornitsaBgMusicBar video').forEach(el => {
                try {
                    el.volume = norm;
                    el.muted = (v === 0);
                } catch (e) {}
            });

            document.querySelectorAll('.gornitsa-yt-iframe').forEach(ifr => {
                try {
                    ifr.contentWindow.postMessage(JSON.stringify({
                        event: 'command',
                        func: 'setVolume',
                        args: [v]
                    }), '*');
                    if (v === 0) {
                        ifr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'mute', args: [] }), '*');
                    } else {
                        ifr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'unMute', args: [] }), '*');
                    }
                } catch (e) {}
            });

            const lbl1 = document.getElementById('modalVolVal');
            if (lbl1) lbl1.textContent = v + '%';
            const lbl2 = document.getElementById('bgVolVal');
            if (lbl2) lbl2.textContent = v + '%';
        },

        getEnabledIndices: function (category) {
            const list = this.library[category] || [];
            const indices = [];
            list.forEach((item, idx) => {
                if (!item.disabled) indices.push(idx);
            });
            return indices;
        },

        findNextEnabledIndex: function (category, currentIndex, stepDir) {
            const list = this.library[category] || [];
            if (list.length === 0) return -1;
            const enabled = this.getEnabledIndices(category);
            if (enabled.length === 0) return -1;

            if (stepDir === 0) {
                return enabled.includes(currentIndex) ? currentIndex : enabled[0];
            }
            const pos = enabled.indexOf(currentIndex);
            if (pos === -1) return enabled[0];
            const nextPos = (pos + stepDir + enabled.length) % enabled.length;
            return enabled[nextPos];
        },

        isUrlInMyList: function (category, url) {
            const clean = String(url || '').trim();
            if (!clean) return false;
            const list = this.library[category] || [];
            return list.some(it => String(it.url || '').trim() === clean);
        },

        // shareToCommonFolder: true -> сохраняется и пользователю, и в Общую папку (/api/media)
        // shareToCommonFolder: false -> сохраняется ТОЛЬКО пользователю в личный список
        addItem: function (category, title, url, sourceType, extra) {
            if (!this.library[category]) this.library[category] = [];
            const opts = extra || {};
            const shareToCommon = opts.shareToCommonFolder !== undefined
                ? Boolean(opts.shareToCommonFolder)
                : true;

            const cleanExtra = Object.assign({}, opts);
            delete cleanExtra.shareToCommonFolder;

            const item = Object.assign({
                id: 'med_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
                title: (title || '').trim() || (url || '').trim(),
                url: (url || '').trim(),
                source: sourceType || this.detectSource(url),
                disabled: false,
                shared: shareToCommon
            }, cleanExtra);

            this.library[category].unshift(item);
            this.save();

            if (shareToCommon) {
                this.saveApiItem(category, item, false);
            }
            return item;
        },

        addUploadedFile: async function (category, file, customTitle) {
            if (!file) return null;
            const id = 'localfile_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
            await LocalFileStore.saveFile(id, file);
            const blobUrl = URL.createObjectURL(file);
            this.blobUrlCache[id] = blobUrl;
            const isAudio = file.type.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|flac)$/i.test(file.name);
            const item = this.addItem(
                category,
                customTitle || file.name.replace(/\.[^/.]+$/, ''),
                'indexeddb:' + id,
                isAudio ? 'local_audio' : 'local_video',
                { fileName: file.name, mimeType: file.type, shareToCommonFolder: false }
            );
            return item;
        },

        sortCategoryAlphabetically: function (category) {
            const list = this.library[category];
            if (!list || list.length < 2) return;
            const currentItem = (this.activeCategory === category) ? list[this.activeIndex] : null;
            const currentBgItem = (this.bgCategory === category) ? list[this.bgIndex] : null;

            list.sort(compareByAlphabet);

            if (currentItem) {
                const newIdx = list.indexOf(currentItem);
                if (newIdx !== -1) this.activeIndex = newIdx;
            }
            if (currentBgItem) {
                const newBgIdx = list.indexOf(currentBgItem);
                if (newBgIdx !== -1) this.bgIndex = newBgIdx;
            }
            this.save();
            this.syncCategoryOrderToApi(category);
        },

        downloadFromSharedToMine: function (category, sharedItem) {
            if (!sharedItem || !sharedItem.url) return false;
            if (this.isUrlInMyList(category, sharedItem.url)) {
                this.showToast(`ℹ️ «${sharedItem.title}» уже есть в вашем списке.`);
                return false;
            }
            this.addItem(category, sharedItem.title, sharedItem.url, sharedItem.source, {
                shareToCommonFolder: false
            });
            const meta = CATEGORY_META[category] || CATEGORY_META.gramophone;
            this.showToast(`✅ Добавлено в ваш раздел «${meta.folderLabel}»: ${sharedItem.title}`);
            return true;
        },

        copyLinkToClipboard: async function (item) {
            if (!item || !item.url) return;
            const text = item.url;
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(text);
                } else {
                    const ta = document.createElement('textarea');
                    ta.value = text;
                    document.body.appendChild(ta);
                    ta.select();
                    document.execCommand('copy');
                    ta.remove();
                }
                this.showToast(`🔗 Ссылка скопирована: ${item.title}`);
            } catch (e) {
                window.prompt('Скопируйте ссылку:', text);
            }
        },

        downloadItemOrLinkFile: async function (item) {
            if (!item || !item.url) return;
            const url = item.url.trim();
            const safeName = (item.title || 'media').replace(/[\\/:*?"<>|]+/g, '_').slice(0, 80);

            if (url.startsWith('synth:')) {
                this.showToast('ℹ️ Это встроенная мелодия Горницы — её можно слушать прямо здесь.');
                return;
            }

            // Если это прямой медиафайл (.mp3, .mp4, .wav, .ogg, .m4a, .webm) — скачиваем сам файл
            const isDirectFile = /\.(mp3|mp4|wav|ogg|m4a|webm)(\?.*)?$/i.test(url) || url.startsWith('blob:');
            if (isDirectFile) {
                const a = document.createElement('a');
                a.href = url;
                a.download = safeName;
                a.target = '_blank';
                a.rel = 'noopener';
                document.body.appendChild(a);
                a.click();
                a.remove();
                this.showToast(`💾 Начато скачивание файла: ${item.title}`);
                return;
            }

            // Для ссылок с YouTube и других сайтов: копируем ссылку и сохраняем текстовый файл со ссылкой
            await this.copyLinkToClipboard(item);
            const fileText = `Название: ${item.title}\r\nСсылка: ${url}\r\n`;
            const blob = new Blob([fileText], { type: 'text/plain;charset=utf-8' });
            const dlUrl = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = dlUrl;
            a.download = `${safeName}.txt`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(dlUrl), 3000);
            this.showToast(`💾 Ссылка скопирована и сохранён файл «${safeName}.txt»`);
        },

        moveItem: function (category, index, direction) {
            const list = this.library[category];
            if (!list || index < 0 || index >= list.length) return false;
            const target = index + direction;
            if (target < 0 || target >= list.length) return false;

            const temp = list[index];
            list[index] = list[target];
            list[target] = temp;

            if (this.activeCategory === category) {
                if (this.activeIndex === index) this.activeIndex = target;
                else if (this.activeIndex === target) this.activeIndex = index;
            }
            if (this.bgCategory === category) {
                if (this.bgIndex === index) this.bgIndex = target;
                else if (this.bgIndex === target) this.bgIndex = index;
            }

            this.save();
            this.syncCategoryOrderToApi(category);
            return true;
        },

        toggleItemDisabled: function (category, index) {
            const list = this.library[category];
            if (!list || !list[index]) return;
            list[index].disabled = !list[index].disabled;
            this.save();
            this.updateApiItem({
                id: list[index]._apiId,
                category,
                title: list[index].title,
                url: list[index].url,
                source: list[index].source,
                disabled: list[index].disabled,
                position: index
            });
            return list[index].disabled;
        },

        removeItem: function (category, index) {
            const list = this.library[category];
            if (list && list[index]) {
                const removed = list.splice(index, 1)[0];
                if (removed && removed.url && removed.url.startsWith('indexeddb:')) {
                    LocalFileStore.deleteFile(removed.url.replace('indexeddb:', ''));
                }
                this.deleteApiItem(removed);
                this.save();
                this.syncCategoryOrderToApi(category);
            }
        },

        resetCategoryToDefault: function (category) {
            if (defaultLibrary[category]) {
                this.library[category] = JSON.parse(JSON.stringify(defaultLibrary[category]));
                this.save();
            }
        },

        detectSource: function (url) {
            const u = (url || '').toLowerCase();
            if (u.startsWith('synth:')) return 'builtin';
            if (u.startsWith('indexeddb:')) return 'local_file';
            if (u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube';
            if (u.includes('vk.com') || u.includes('vkvideo.ru')) return 'vk';
            if (u.includes('rutube.ru')) return 'rutube';
            if (u.includes('drive.google.com')) return 'gdrive';
            if (u.includes('pexels.com')) return 'pexels';
            if (u.includes('archive.org')) return 'archive';
            if (u.includes('clipmuz')) return 'clipmuz';
            if (u.includes('mobclip')) return 'mobclip';
            return 'server';
        },

        getYouTubeEmbedUrl: function (url) {
            let videoId = '';
            let listId = '';
            try {
                const uObj = new URL(url);
                if (uObj.hostname.includes('youtu.be')) {
                    videoId = uObj.pathname.slice(1);
                } else if (uObj.pathname.includes('/embed/')) {
                    const parts = uObj.pathname.split('/embed/');
                    videoId = parts[1] ? parts[1].split(/[/?&]/)[0] : '';
                    listId = uObj.searchParams.get('list') || '';
                } else if (uObj.pathname.includes('/shorts/')) {
                    const parts = uObj.pathname.split('/shorts/');
                    videoId = parts[1] ? parts[1].split(/[/?&]/)[0] : '';
                } else {
                    videoId = uObj.searchParams.get('v') || '';
                    listId = uObj.searchParams.get('list') || '';
                }
            } catch (e) {
                const m = url.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
                if (m) videoId = m[1];
            }

            if (listId && listId.startsWith('RD')) {
                listId = '';
            }

            const params = 'autoplay=1&rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&enablejsapi=1&fs=1';
            if (videoId && listId) {
                return `https://www.youtube-nocookie.com/embed/${videoId}?list=${listId}&${params}`;
            } else if (videoId) {
                return `https://www.youtube-nocookie.com/embed/${videoId}?${params}`;
            } else if (listId) {
                return `https://www.youtube-nocookie.com/embed/videoseries?list=${listId}&${params}`;
            }
            return url;
        },

        getVkEmbedUrl: function (url) {
            try {
                const uObj = new URL(url);
                if (uObj.pathname.includes('video_ext.php')) {
                    uObj.searchParams.set('autoplay', '1');
                    return uObj.toString();
                }
                const fullStr = `${uObj.pathname}${uObj.search}${uObj.hash}`;
                const m = fullStr.match(/(?:video|clip)(-?\d+)_(\d+)/i);
                if (m) {
                    const oid = m[1];
                    const id = m[2];
                    const hash = uObj.searchParams.get('hash') || '';
                    return `https://vk.com/video_ext.php?oid=${oid}&id=${id}&autoplay=1${hash ? '&hash=' + encodeURIComponent(hash) : ''}`;
                }
            } catch (e) {
                const m = String(url).match(/(?:video|clip)(-?\d+)_(\d+)/i);
                if (m) {
                    return `https://vk.com/video_ext.php?oid=${m[1]}&id=${m[2]}&autoplay=1`;
                }
            }
            return null;
        },

        getRutubeEmbedUrl: function (url) {
            try {
                const uObj = new URL(url);
                const pToken = uObj.searchParams.get('p') || '';
                const m = uObj.pathname.match(/\/(?:play\/embed|video(?:\/private)?|shorts)\/([a-zA-Z0-9]+)/i);
                if (m && m[1]) {
                    return `https://rutube.ru/play/embed/${m[1]}/${pToken ? '?p=' + encodeURIComponent(pToken) : ''}`;
                }
            } catch (e) {
                const m = String(url).match(/rutube\.ru\/(?:play\/embed|video(?:\/private)?|shorts)\/([a-zA-Z0-9]+)/i);
                if (m && m[1]) {
                    return `https://rutube.ru/play/embed/${m[1]}/`;
                }
            }
            return null;
        },

        getGoogleDriveEmbedUrl: function (url) {
            try {
                const uObj = new URL(url);
                const m = uObj.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
                const fileId = (m && m[1]) || uObj.searchParams.get('id') || '';
                if (fileId) {
                    return `https://drive.google.com/file/d/${fileId}/preview`;
                }
            } catch (e) {}
            return null;
        },

        resolveEmbedInfo: function (url) {
            const clean = String(url || '').trim();
            const lower = clean.toLowerCase();
            if (lower.includes('youtube.com') || lower.includes('youtu.be')) {
                return { type: 'youtube', embedUrl: this.getYouTubeEmbedUrl(clean) };
            }
            if (lower.includes('vk.com') || lower.includes('vkvideo.ru')) {
                const vkUrl = this.getVkEmbedUrl(clean);
                if (vkUrl) return { type: 'vk', embedUrl: vkUrl };
            }
            if (lower.includes('rutube.ru')) {
                const rtUrl = this.getRutubeEmbedUrl(clean);
                if (rtUrl) return { type: 'rutube', embedUrl: rtUrl };
            }
            if (lower.includes('drive.google.com')) {
                const gdUrl = this.getGoogleDriveEmbedUrl(clean);
                if (gdUrl) return { type: 'gdrive', embedUrl: gdUrl };
            }
            return null;
        },

        buildProtectedEmbedBox: function (embedInfo, heightCss, isCompact) {
            const boxStyle = heightCss
                ? `position:relative; width:100%; height:${heightCss}; background:#000; border-radius:10px; overflow:hidden; border:2px solid #d4af37;`
                : `position:relative; width:100%; padding-top:56.25%; background:#000; border-radius:10px; overflow:hidden; border:2px solid #d4af37;`;

            if (embedInfo.type === 'youtube') {
                return `
                    <div class="gornitsa-video-stage" style="${boxStyle}">
                        <iframe class="gornitsa-yt-iframe" src="${embedInfo.embedUrl}"
                            style="position:absolute; inset:0; width:100%; height:100%; border:0;"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                            allowfullscreen
                            sandbox="allow-scripts allow-same-origin allow-presentation"></iframe>
                        <div title="Просмотр внутри окна Сказочной Горницы"
                            style="position:absolute; top:0; left:0; right:0; height:${isCompact ? '34px' : '54px'}; z-index:4; background:transparent; cursor:default;"
                            onclick="event.stopPropagation(); event.preventDefault();"></div>
                        <div title="Переход на внешний сайт отключён"
                            style="position:absolute; bottom:0; right:42px; width:115px; height:42px; z-index:4; background:transparent; cursor:default;"
                            onclick="event.stopPropagation(); event.preventDefault();"></div>
                    </div>
                `;
            }

            return `
                <div class="gornitsa-video-stage" style="${boxStyle}">
                    <iframe class="gornitsa-ext-iframe" src="${embedInfo.embedUrl}"
                        style="position:absolute; inset:0; width:100%; height:100%; border:0;"
                        allow="autoplay; encrypted-media; fullscreen; picture-in-picture; screen-wake-lock"
                        allowfullscreen></iframe>
                    <div title="Просмотр внутри окна Сказочной Горницы"
                        style="position:absolute; top:0; left:0; right:0; height:${isCompact ? '26px' : '40px'}; z-index:4; background:transparent; cursor:default;"
                        onclick="event.stopPropagation(); event.preventDefault();"></div>
                </div>
            `;
        },

        buildProtectedYouTubeBox: function (url, heightCss, isCompact) {
            return this.buildProtectedEmbedBox({ type: 'youtube', embedUrl: this.getYouTubeEmbedUrl(url) }, heightCss, isCompact);
        },

        // Фоновый мини-плеер для Граммофона (Музыка), Кота Баюна (Песни) и Зеркала (Клипы)
        startBackgroundMusic: async function (category, requestedIndex) {
            let bigModal = document.getElementById('gornitsaMediaModal');
            if (bigModal) bigModal.remove();
            FairyTaleSynth.stop();

            this.bgCategory = category || 'gramophone';
            const list = this.library[this.bgCategory] || [];

            let targetIdx = typeof requestedIndex === 'number' ? requestedIndex : this.bgIndex;
            const enabledIndices = this.getEnabledIndices(this.bgCategory);

            if (enabledIndices.length > 0 && !enabledIndices.includes(targetIdx)) {
                targetIdx = enabledIndices[0];
            }
            this.bgIndex = targetIdx;

            const item = enabledIndices.includes(this.bgIndex) ? list[this.bgIndex] : null;
            const meta = CATEGORY_META[this.bgCategory] || CATEGORY_META.gramophone;
            const vol = this.getVolume(this.bgCategory);

            let bar = document.getElementById('gornitsaBgMusicBar');
            if (!bar) {
                bar = document.createElement('div');
                bar.id = 'gornitsaBgMusicBar';
                bar.style.cssText = `
                    position: fixed; bottom: 18px; left: 18px; z-index: 250;
                    width: min(490px, calc(100vw - 90px));
                    background: linear-gradient(135deg, rgba(43, 24, 10, 0.97), rgba(22, 12, 5, 0.99));
                    border: 2px solid #d4af37; border-radius: 14px;
                    padding: 12px 14px; color: #f4e8d1;
                    font-family: 'Georgia', serif;
                    box-shadow: 0 12px 36px rgba(0,0,0,0.92);
                `;
                document.body.appendChild(bar);
            }

            let url = item ? (item.url || '').trim() : '';
            if (item && url.startsWith('indexeddb:')) {
                const fileId = url.replace('indexeddb:', '');
                if (!this.blobUrlCache[fileId]) {
                    this.blobUrlCache[fileId] = await LocalFileStore.getFileUrl(fileId);
                }
                url = this.blobUrlCache[fileId] || '';
            }

            let engineHTML = '';
            if (!item) {
                const emptyMessage = list.length === 0
                    ? 'Ваш личный список пока пуст. Откройте «📂 Общая папка» или добавьте ссылку.'
                    : 'Все записи временно скрыты. Откройте «⚙ Настройки», чтобы включить нужные.';
                engineHTML = `<div style="margin-top:8px; padding:9px 10px; background:rgba(0,0,0,0.3); border-radius:7px; color:#ffe599; font-size:12.5px;">${emptyMessage}</div>`;
            } else if (url.startsWith('synth:')) {
                const mode = url.split(':')[1] || 'waltz';
                FairyTaleSynth.play(mode, vol / 100);
                engineHTML = `
                    <div style="margin-top:7px; font-size:12.5px; color:#50fa7b; display:flex; align-items:center; justify-content:space-between; background:rgba(0,0,0,0.3); padding:5px 10px; border-radius:7px;">
                        <span>🎶 Звучит мелодия...</span>
                        <button id="bgPauseSynthBtn" style="background:#4a2c14; color:#ffd700; border:1px solid #d4af37; border-radius:5px; padding:3px 10px; cursor:pointer; font-size:12px; font-family:'Georgia',serif;">⏸ Пауза</button>
                    </div>
                `;
            } else if (this.resolveEmbedInfo(url)) {
                const embedInfo = this.resolveEmbedInfo(url);
                engineHTML = `<div style="margin-top:8px;">${this.buildProtectedEmbedBox(embedInfo, this.bgCategory === 'mirror' ? '210px' : '120px', true)}</div>`;
            } else {
                const fullUrl = (url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:'))
                    ? url : (BEGET_SERVER_BASE_URL + url);
                const isVideo = /\.(mp4|webm)(\?.*)?$/i.test(fullUrl) || item.source === 'local_video' || item.source === 'server';
                if (isVideo && !/\.(mp3|wav|ogg)$/i.test(fullUrl)) {
                    engineHTML = `
                        <div style="margin-top:8px; position:relative;">
                            <video id="bgMediaEl" controls autoplay style="width:100%; max-height:${this.bgCategory === 'mirror' ? '230px' : '150px'}; border-radius:8px; background:#000; border:1px solid #d4af37;">
                                <source src="${fullUrl}">
                            </video>
                        </div>
                    `;
                } else {
                    engineHTML = `
                        <div style="margin-top:8px;">
                            <audio id="bgMediaEl" controls autoplay style="width:100%; height:34px;">
                                <source src="${fullUrl}">
                            </audio>
                        </div>
                    `;
                }
            }

            bar.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
                    <div style="overflow:hidden; flex:1; min-width:160px;">
                        <div style="font-size:12px; color:#ffd700; font-weight:bold;">
                            ${meta.shortTitle} • Вкл: ${enabledIndices.length}/${list.length}
                        </div>
                        <div style="font-size:13.5px; color:#fff; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;" title="${item ? item.title : ''}">
                            ${item ? `🎵 ${item.title}` : (list.length === 0 ? 'Личный список пуст' : 'Все записи скрыты')}
                        </div>
                    </div>
                    <div style="display:flex; gap:4px; flex-shrink:0; align-items:center; flex-wrap:wrap;">
                        <button id="bgPrevBtn" title="Предыдущая запись" style="background:#5c4033; color:#ffd700; border:1px solid #d4af37; border-radius:6px; padding:4px 7px; cursor:pointer; font-size:12px;">⏮</button>
                        <button id="bgNextBtn" title="Следующая запись" style="background:#5c4033; color:#ffd700; border:1px solid #d4af37; border-radius:6px; padding:4px 7px; cursor:pointer; font-size:12px;">⏭</button>
                        <button id="bgOpenSharedBtn" title="Открыть Общую папку (Музыка / Песни / Клипы по алфавиту) для просмотра и скачивания" style="background:#1b5e20; color:#fff; border:1.5px solid #50fa7b; border-radius:6px; padding:4px 8px; cursor:pointer; font-size:12px; font-weight:bold; font-family:'Georgia',serif;">📂 Общая папка</button>
                        <button id="bgSettingsToggleBtn" title="Настройки очереди, звука и добавления ссылок" style="background:${this.bgSettingsOpen ? '#8c6239' : '#4a2c14'}; color:#ffd700; border:1.5px solid #ffd700; border-radius:6px; padding:4px 8px; cursor:pointer; font-size:12px; font-weight:bold; font-family:'Georgia',serif;">
                            ⚙ ${this.bgSettingsOpen ? '▲' : '▼'}
                        </button>
                        <button id="bgExpandModalBtn" title="Развернуть полное окно плеера и добавления" style="background:#2e5cb8; color:#fff; border:1px solid #ffd700; border-radius:6px; padding:4px 8px; cursor:pointer; font-size:12px;">❐</button>
                        <button id="bgMediaHelpBtn" title="Справка №1: откуда брать ссылки и файлы, способы скачивания и ограничения" style="background:linear-gradient(to bottom, #ffd700, #d4af37); color:#000000; border:1.5px solid #fffdf7; width:26px; height:26px; border-radius:50%; cursor:pointer; font-family:Arial,sans-serif; font-size:14px; font-weight:bold; display:inline-flex; align-items:center; justify-content:center;">?</button>
                        <button id="bgPlayerGuideBtn" title="Справка №2: как пользоваться плеером, порядок загрузки, где что лежит и значение кнопок" style="background:linear-gradient(to bottom, #38bdf8, #0284c7); color:#ffffff; border:1.5px solid #e0f2fe; width:26px; height:26px; border-radius:50%; cursor:pointer; font-family:Arial,sans-serif; font-size:14px; font-weight:bold; display:inline-flex; align-items:center; justify-content:center; box-shadow:0 0 8px rgba(56,189,248,0.5);">?</button>
                        <button id="bgStopBtn" title="Выключить" style="background:#8b0000; color:#fff; border:1px solid #ffd700; border-radius:6px; padding:4px 8px; cursor:pointer; font-size:12px; font-weight:bold;">✖</button>
                    </div>
                </div>
                ${engineHTML}
                <div id="bgSettingsDrawer" style="display:${this.bgSettingsOpen ? 'block' : 'none'}; margin-top:10px; padding-top:10px; border-top:1px dashed rgba(212,175,55,0.5);">
                    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:8px; background:rgba(0,0,0,0.35); padding:6px 10px; border-radius:8px; border:1px solid rgba(212,175,55,0.35);">
                        <span style="font-size:12.5px; color:#ffd700; font-weight:bold;">🔊 Звук:</span>
                        <input type="range" id="bgVolSlider" min="0" max="100" value="${vol}" style="flex:1; accent-color:#ffd700; cursor:pointer;">
                        <span id="bgVolVal" style="font-size:12.5px; color:#fff; min-width:36px; text-align:right; font-weight:bold;">${vol}%</span>
                        <button id="bgSortAlphaBtn" title="Отсортировать мой список по алфавиту (А → Я)" style="background:#3b2312; color:#ffd700; border:1px solid #d4af37; border-radius:5px; padding:3px 8px; cursor:pointer; font-size:11.5px; font-weight:bold;">🔤 А→Я</button>
                    </div>
                    <div id="bgPlaylistItems" style="max-height:175px; overflow-y:auto; display:flex; flex-direction:column; gap:5px; padding-right:3px;"></div>
                </div>
            `;

            const mediaEl = document.getElementById('bgMediaEl');
            if (mediaEl) {
                mediaEl.volume = vol / 100;
                mediaEl.onended = () => {
                    const nextIdx = this.findNextEnabledIndex(this.bgCategory, this.bgIndex, 1);
                    if (nextIdx !== -1) this.startBackgroundMusic(this.bgCategory, nextIdx);
                };
            }

            document.getElementById('bgPrevBtn').onclick = () => {
                const prevIdx = this.findNextEnabledIndex(this.bgCategory, this.bgIndex, -1);
                if (prevIdx !== -1) this.startBackgroundMusic(this.bgCategory, prevIdx);
            };
            document.getElementById('bgNextBtn').onclick = () => {
                const nextIdx = this.findNextEnabledIndex(this.bgCategory, this.bgIndex, 1);
                if (nextIdx !== -1) this.startBackgroundMusic(this.bgCategory, nextIdx);
            };
            document.getElementById('bgOpenSharedBtn').onclick = () => {
                const cat = this.bgCategory;
                const idx = this.bgIndex;
                this.stopBackgroundMusic();
                this.openPlayerModal(cat, idx, 'shared');
            };
            document.getElementById('bgSettingsToggleBtn').onclick = () => {
                this.bgSettingsOpen = !this.bgSettingsOpen;
                const dr = document.getElementById('bgSettingsDrawer');
                const btn = document.getElementById('bgSettingsToggleBtn');
                if (dr) dr.style.display = this.bgSettingsOpen ? 'block' : 'none';
                if (btn) {
                    btn.style.background = this.bgSettingsOpen ? '#8c6239' : '#4a2c14';
                    btn.innerHTML = `⚙ ${this.bgSettingsOpen ? '▲' : '▼'}`;
                }
            };
            document.getElementById('bgExpandModalBtn').onclick = () => {
                const cat = this.bgCategory;
                const idx = this.bgIndex;
                this.stopBackgroundMusic();
                this.openPlayerModal(cat, idx, 'my');
            };
            document.getElementById('bgMediaHelpBtn').onclick = () => this.openMediaHelpModal();
            document.getElementById('bgPlayerGuideBtn').onclick = () => this.openPlayerGuideModal();
            document.getElementById('bgStopBtn').onclick = () => this.stopBackgroundMusic();

            const sortBtn = document.getElementById('bgSortAlphaBtn');
            if (sortBtn) {
                sortBtn.onclick = () => {
                    this.sortCategoryAlphabetically(this.bgCategory);
                    this.renderBgPlaylistSettings();
                    this.showToast('🔤 Ваш список отсортирован по алфавиту');
                };
            }

            const volSlider = document.getElementById('bgVolSlider');
            if (volSlider) {
                volSlider.oninput = (e) => this.setVolume(this.bgCategory, e.target.value);
            }

            const pauseBtn = document.getElementById('bgPauseSynthBtn');
            if (pauseBtn) {
                pauseBtn.onclick = () => {
                    if (FairyTaleSynth.isPlaying) {
                        FairyTaleSynth.stop();
                        pauseBtn.textContent = '▶ Играть';
                    } else {
                        const mode = url.split(':')[1] || 'waltz';
                        FairyTaleSynth.play(mode, this.getVolume(this.bgCategory) / 100);
                        pauseBtn.textContent = '⏸ Пауза';
                    }
                };
            }

            this.renderBgPlaylistSettings();
        },

        renderBgPlaylistSettings: function () {
            const container = document.getElementById('bgPlaylistItems');
            if (!container || !this.bgCategory) return;
            const list = this.library[this.bgCategory] || [];
            container.innerHTML = '';
            if (list.length === 0) {
                const emptyMessage = document.createElement('div');
                emptyMessage.textContent = 'Личный список пуст — загляните в «📂 Общая папка»';
                emptyMessage.style.cssText = 'padding:8px; color:#ffe599; text-align:center; font-size:12px;';
                container.appendChild(emptyMessage);
                return;
            }

            list.forEach((item, idx) => {
                const isCurrent = (idx === this.bgIndex && !item.disabled);
                const row = document.createElement('div');
                row.style.cssText = `
                    display:flex; align-items:center; justify-content:space-between; gap:6px;
                    padding:5px 8px; border-radius:6px; font-size:12.5px;
                    background:${isCurrent ? 'rgba(212,175,55,0.28)' : 'rgba(255,255,255,0.05)'};
                    border:1px solid ${isCurrent ? '#ffd700' : 'rgba(212,175,55,0.2)'};
                    opacity:${item.disabled ? '0.5' : '1'};
                `;

                const titleSpan = document.createElement('span');
                titleSpan.style.cssText = `
                    flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; cursor:pointer;
                    text-decoration:${item.disabled ? 'line-through' : 'none'};
                    color:${isCurrent ? '#ffd700' : '#f4e8d1'};
                `;
                titleSpan.textContent = `${idx + 1}. ${item.title}`;
                titleSpan.title = item.disabled ? 'Запись временно скрыта (нажмите 🙈 справа, чтобы включить)' : 'Нажмите, чтобы проиграть';
                titleSpan.onclick = () => {
                    if (item.disabled) {
                        item.disabled = false;
                        this.save();
                    }
                    this.startBackgroundMusic(this.bgCategory, idx);
                };

                const controls = document.createElement('div');
                controls.style.cssText = 'display:flex; gap:3px; flex-shrink:0;';

                const upBtn = document.createElement('button');
                upBtn.textContent = '⬆';
                upBtn.title = 'Переместить выше в очереди';
                upBtn.disabled = (idx === 0);
                upBtn.style.cssText = 'background:#3b2312; color:#ffd700; border:1px solid #8b5a2b; border-radius:4px; padding:1px 5px; cursor:pointer; font-size:11px;';
                upBtn.onclick = (e) => {
                    e.stopPropagation();
                    if (this.moveItem(this.bgCategory, idx, -1)) {
                        this.renderBgPlaylistSettings();
                    }
                };

                const downBtn = document.createElement('button');
                downBtn.textContent = '⬇';
                downBtn.title = 'Переместить ниже в очереди';
                downBtn.disabled = (idx === list.length - 1);
                downBtn.style.cssText = 'background:#3b2312; color:#ffd700; border:1px solid #8b5a2b; border-radius:4px; padding:1px 5px; cursor:pointer; font-size:11px;';
                downBtn.onclick = (e) => {
                    e.stopPropagation();
                    if (this.moveItem(this.bgCategory, idx, 1)) {
                        this.renderBgPlaylistSettings();
                    }
                };

                const toggleBtn = document.createElement('button');
                toggleBtn.innerHTML = item.disabled ? '🙈 Скрыт' : '👁 Вкл';
                toggleBtn.title = item.disabled ? 'Нажмите, чтобы снова слушать' : 'Временно скрыть запись';
                toggleBtn.style.cssText = `
                    background:${item.disabled ? '#520f04' : '#1b5e20'};
                    color:${item.disabled ? '#ffccbc' : '#fff'};
                    border:1px solid #d4af37; border-radius:4px; padding:1px 6px; cursor:pointer; font-size:11px;
                `;
                toggleBtn.onclick = (e) => {
                    e.stopPropagation();
                    const nowDisabled = this.toggleItemDisabled(this.bgCategory, idx);
                    if (nowDisabled && idx === this.bgIndex) {
                        const nextIdx = this.findNextEnabledIndex(this.bgCategory, idx, 1);
                        if (nextIdx !== -1) {
                            this.startBackgroundMusic(this.bgCategory, nextIdx);
                            return;
                        } else {
                            FairyTaleSynth.stop();
                        }
                    }
                    this.renderBgPlaylistSettings();
                };

                controls.appendChild(upBtn);
                controls.appendChild(downBtn);
                controls.appendChild(toggleBtn);

                row.appendChild(titleSpan);
                row.appendChild(controls);
                container.appendChild(row);
            });
        },

        stopBackgroundMusic: function () {
            FairyTaleSynth.stop();
            const bar = document.getElementById('gornitsaBgMusicBar');
            if (bar) bar.remove();
            this.bgCategory = null;
        },

        onLocationChange: function () {
            // Фоновая музыка и клипы продолжают играть по всему сайту
        },

        buildPlayerHTML: async function (item, category) {
            FairyTaleSynth.stop();
            if (!item || !item.url) {
                const list = this.library[category || this.activeCategory] || [];
                const message = list.length === 0
                    ? 'Ваш личный список пока пуст. Добавьте ссылку справа или выберите готовую в «📂 Общая папка»!'
                    : 'Нет активных записей для воспроизведения. Включите запись в списке справа или откройте «📂 Общая папка»!';
                return `<div style="padding:40px; text-align:center; color:#ffe599; line-height:1.5;">${message}</div>`;
            }

            const vol = this.getVolume(category || this.activeCategory);
            let url = item.url.trim();

            if (url.startsWith('indexeddb:')) {
                const fileId = url.replace('indexeddb:', '');
                if (!this.blobUrlCache[fileId]) {
                    this.blobUrlCache[fileId] = await LocalFileStore.getFileUrl(fileId);
                }
                url = this.blobUrlCache[fileId] || '';
                if (!url) {
                    return `<div style="padding:30px; text-align:center; color:#ff9e80;">Локальный файл не найден в памяти браузера. Загрузите его заново.</div>`;
                }
            }

            if (url.startsWith('synth:')) {
                const mode = url.split(':')[1] || 'waltz';
                FairyTaleSynth.play(mode, vol / 100);
                return `
                    <div class="gornitsa-video-stage" style="padding:45px 20px; text-align:center; background:radial-gradient(circle, #3b2210 0%, #1a0d05 100%); border-radius:10px; border:2px solid #d4af37;">
                        <div style="font-size:60px; margin-bottom:12px;">🎻✨</div>
                        <div style="font-size:20px; color:#ffd700; font-weight:bold; margin-bottom:10px;">${item.title}</div>
                        <div style="font-size:15px; color:#50fa7b; margin-bottom:18px;">Сейчас звучит встроенная мелодия Горницы (громкость: ${vol}%)</div>
                        <button onclick="GornitsaMedia.startBackgroundMusic('${this.activeCategory}', ${this.activeIndex})" style="background:linear-gradient(to bottom, #7a5230, #4a301a); color:#ffd700; border:2px solid #ffd700; padding:10px 22px; border-radius:8px; cursor:pointer; font-family:'Georgia',serif; font-size:15px; font-weight:bold;">
                            🔉 Свернуть окно и оставить музыку фоном
                        </button>
                    </div>
                `;
            }

            const embedInfo = this.resolveEmbedInfo(url);
            if (embedInfo) {
                const heightCss = this.isModalFullscreen ? 'calc(100vh - 135px)' : null;
                return `
                    ${this.buildProtectedEmbedBox(embedInfo, heightCss, false)}
                    <div style="margin-top:8px; font-size:13px; color:#ffd700; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                        <span>▶ Сейчас играет в окне: <b>${item.title}</b></span>
                        <div style="display:flex; gap:8px; align-items:center;">
                            <button onclick="GornitsaMedia.toggleModalFullscreen()" style="background:linear-gradient(to bottom, #5c3512, #361e09); color:#ffd700; border:1.5px solid #d4af37; border-radius:6px; padding:4px 12px; cursor:pointer; font-family:'Georgia',serif; font-size:12.5px; font-weight:bold;">
                                ${this.isModalFullscreen ? '❐ Обычное окно' : '⛶ Развернуть на весь экран'}
                            </button>
                        </div>
                    </div>
                `;
            }

            const isAudioOnly = url.match(/\.(mp3|wav|ogg|m4a)(\?.*)?$/i) || item.source === 'local_audio';
            if (isAudioOnly) {
                const fullAudioUrl = (url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:'))
                    ? url : (BEGET_SERVER_BASE_URL + url);
                return `
                    <div class="gornitsa-video-stage" style="padding:36px 20px; text-align:center; background:radial-gradient(circle, #3b2210 0%, #1a0d05 100%); border-radius:10px; border:2px solid #d4af37;">
                        <div style="font-size:54px; margin-bottom:12px;">🎶</div>
                        <div style="font-size:18px; color:#ffd700; font-weight:bold; margin-bottom:16px;">${item.title}</div>
                        <audio id="modalActiveMediaEl" controls autoplay style="width:90%; max-width:460px;">
                            <source src="${fullAudioUrl}">
                        </audio>
                    </div>
                `;
            }

            const fullVideoUrl = (url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:'))
                ? url : (BEGET_SERVER_BASE_URL + url);
            const maxH = this.isModalFullscreen ? 'calc(100vh - 140px)' : '440px';

            return `
                <div class="gornitsa-video-stage" style="background:#000; border-radius:10px; overflow:hidden; border:2px solid #d4af37; text-align:center; position:relative;">
                    <video id="modalActiveMediaEl" controls autoplay style="width:100%; max-height:${maxH}; display:block; margin:0 auto;">
                        <source src="${fullVideoUrl}">
                    </video>
                </div>
                <div style="margin-top:8px; font-size:13px; color:#ffd700; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <span>▶ Сейчас играет: <b>${item.title}</b></span>
                    <button onclick="GornitsaMedia.toggleModalFullscreen()" style="background:linear-gradient(to bottom, #5c3512, #361e09); color:#ffd700; border:1.5px solid #d4af37; border-radius:6px; padding:4px 12px; cursor:pointer; font-family:'Georgia',serif; font-size:12.5px; font-weight:bold;">
                        ${this.isModalFullscreen ? '❐ Обычное окно' : '⛶ Развернуть на весь экран'}
                    </button>
                </div>
            `;
        },

        toggleModalFullscreen: function () {
            const win = document.getElementById('gornitsaMediaWin');
            if (!win) return;
            this.isModalFullscreen = !this.isModalFullscreen;

            if (this.isModalFullscreen) {
                win.style.width = '100vw';
                win.style.height = '100vh';
                win.style.maxHeight = '100vh';
                win.style.borderRadius = '0';
                if (win.requestFullscreen) {
                    win.requestFullscreen().catch(() => {});
                }
            } else {
                win.style.width = 'min(1100px, 96vw)';
                win.style.height = 'auto';
                win.style.maxHeight = '93vh';
                win.style.borderRadius = '16px';
                if (document.fullscreenElement && document.exitFullscreen) {
                    document.exitFullscreen().catch(() => {});
                }
            }

            const fsBtn = document.getElementById('modalFullscreenToggleBtn');
            if (fsBtn) {
                fsBtn.innerHTML = this.isModalFullscreen ? '❐ Обычное окно' : '⛶ На весь экран';
            }
            this.applyModalLayout();
            this.renderModalPlayerOnly();
        },

        applyModalLayout: function () {
            const grid = document.getElementById('mediaModalBodyGrid');
            const settingsBox = document.getElementById('mediaSettingsSidePanel');
            if (!grid || !settingsBox) return;

            if (!this.modalSettingsOpen) {
                settingsBox.style.display = 'none';
                grid.style.gridTemplateColumns = '1fr';
            } else {
                settingsBox.style.display = 'flex';
                grid.style.gridTemplateColumns = window.innerWidth < 860 ? '1fr' : '1.35fr 1.15fr';
            }
        },

        openPlayerModal: function (category, startIndex, initialTab) {
            this.stopBackgroundMusic();
            this.activeCategory = category || 'mirror';
            const openedCategory = this.activeCategory;
            this.isModalFullscreen = false;
            this.modalSettingsOpen = true;
            this.activeSharedOverrideItem = null;
            this.modalTab = initialTab === 'shared' ? 'shared' : 'my';
            this.sharedFolderCat = SHARED_FOLDER_CATEGORIES.includes(this.activeCategory)
                ? this.activeCategory
                : 'gramophone';
            this.sharedSearchQuery = '';
            this.sharedLetterFilter = 'ALL';

            const enabled = this.getEnabledIndices(this.activeCategory);
            if (typeof startIndex === 'number') {
                this.activeIndex = startIndex;
            } else {
                this.activeIndex = enabled.length > 0 ? enabled[0] : 0;
            }
            sessionStorage.setItem('GORNITSA_MEDIA_WINDOW', JSON.stringify({
                category: this.activeCategory, index: this.activeIndex
            }));

            let existing = document.getElementById('gornitsaMediaModal');
            if (existing) existing.remove();

            const meta = CATEGORY_META[this.activeCategory] || CATEGORY_META.mirror;
            const vol = this.getVolume(this.activeCategory);
            const isBgCapable = (this.activeCategory === 'gramophone' || this.activeCategory === 'bayun' || this.activeCategory === 'mirror');

            const overlay = document.createElement('div');
            overlay.id = 'gornitsaMediaModal';
            overlay.style.cssText = `
                position: fixed; inset: 0; z-index: 9500;
                background: rgba(10, 5, 2, 0.88);
                display: flex; align-items: center; justify-content: center;
                padding: 12px; font-family: 'Georgia', serif;
                backdrop-filter: blur(4px);
            `;

            const win = document.createElement('div');
            win.id = 'gornitsaMediaWin';
            win.style.cssText = `
                width: min(1100px, 96vw); max-height: 93vh;
                background: linear-gradient(135deg, #2b180a 0%, #1c0f06 100%);
                border: 4px solid #8b5a2b; outline: 2px solid #d4af37;
                border-radius: 16px; color: #f4e8d1;
                display: flex; flex-direction: column; overflow: hidden;
                box-shadow: 0 20px 60px rgba(0,0,0,0.95);
                transition: width 0.2s ease, height 0.2s ease;
            `;

            win.innerHTML = `
                <div style="padding:10px 16px; background:linear-gradient(to bottom, #422611, #241307); border-bottom:2px solid #d4af37; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                    <div style="min-width:0; flex:1 1 240px;">
                        <div style="font-size:18px; font-weight:bold; color:#ffd700; line-height:1.2;">${meta.title}</div>
                        <div style="font-size:12px; color:#e0cba8; margin-top:2px; line-height:1.25;">${meta.subtitle}</div>
                    </div>
                    <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; flex-shrink:0;">
                        ${isBgCapable ? `
                            <button id="switchToMiniBgBtn" title="Свернуть плеер в компактное окошко внизу слева, чтобы слушать во время прогулки по сайту" style="background:linear-gradient(to bottom, #7a5230, #4a301a); color:#ffd700; border:1.5px solid #ffd700; padding:5px 9px; border-radius:7px; cursor:pointer; font-family:'Georgia',serif; font-size:11.5px; font-weight:bold; white-space:nowrap;">
                                🔉 В фон
                            </button>
                        ` : ''}
                        <button id="modalSettingsToggleBtn" title="Скрыть или показать правую панель со списками и Общей папкой" style="background:linear-gradient(to bottom, #6b4423, #3e2410); color:#ffd700; border:1.5px solid #d4af37; padding:5px 10px; border-radius:7px; cursor:pointer; font-family:'Georgia',serif; font-size:11.5px; font-weight:bold; white-space:nowrap;">
                            ⚙ Списки и папка ▲
                        </button>
                        <button id="modalFullscreenToggleBtn" title="Развернуть видео на весь экран" style="background:linear-gradient(to bottom, #2e5cb8, #1b3875); color:#fff; border:1.5px solid #ffd700; padding:5px 10px; border-radius:7px; cursor:pointer; font-family:'Georgia',serif; font-size:11.5px; font-weight:bold; white-space:nowrap;">
                            ⛶ Весь экран
                        </button>
                        <button id="modalMediaHelpBtn" title="Справка №1: откуда брать ссылки и файлы, способы скачивания и ограничения" style="background:linear-gradient(to bottom, #ffd700, #d4af37); color:#000000; border:2px solid #fffdf7; width:30px; height:30px; border-radius:50%; cursor:pointer; font-family:Arial,sans-serif; font-size:16px; font-weight:bold; display:inline-flex; align-items:center; justify-content:center; box-shadow:0 0 8px rgba(255,215,0,0.55); flex-shrink:0;">
                            ?
                        </button>
                        <button id="modalPlayerGuideBtn" title="Справка №2: как пользоваться плеером, порядок загрузки, где что находится и что значит каждая кнопка" style="background:linear-gradient(to bottom, #38bdf8, #0284c7); color:#ffffff; border:2px solid #e0f2fe; width:30px; height:30px; border-radius:50%; cursor:pointer; font-family:Arial,sans-serif; font-size:16px; font-weight:bold; display:inline-flex; align-items:center; justify-content:center; box-shadow:0 0 9px rgba(56,189,248,0.65); flex-shrink:0;">
                            ?
                        </button>
                        <button id="closeMediaModalBtn" title="Закрыть окно плеера" style="background:linear-gradient(to bottom, #8b0000, #500000); color:#fff; border:1.5px solid #ffd700; padding:5px 12px; border-radius:7px; cursor:pointer; font-family:'Georgia',serif; font-size:12px; font-weight:bold; white-space:nowrap;">
                            ✖ Закрыть
                        </button>
                    </div>
                </div>

                <div style="display:grid; grid-template-columns: 1.35fr 1.15fr; gap:16px; padding:14px 18px; overflow-y:auto; flex:1;" id="mediaModalBodyGrid">
                    <!-- Левая часть: окно проигрывателя -->
                    <div style="display:flex; flex-direction:column; justify-content:center;">
                        <div id="mediaPlayerContainer"></div>
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-top:10px; background:rgba(0,0,0,0.35); padding:8px 12px; border-radius:8px; border:1px solid rgba(212,175,55,0.35); flex-wrap:wrap;">
                            <div style="display:flex; gap:6px;">
                                <button id="modalPrevTrackBtn" title="Включить предыдущую запись из вашего списка" style="background:#5c4033; color:#ffd700; border:1px solid #d4af37; border-radius:6px; padding:5px 12px; cursor:pointer; font-family:'Georgia',serif; font-size:13px; font-weight:bold;">⏮ Предыдущий</button>
                                <button id="modalNextTrackBtn" title="Включить следующую запись из вашего списка" style="background:#5c4033; color:#ffd700; border:1px solid #d4af37; border-radius:6px; padding:5px 12px; cursor:pointer; font-family:'Georgia',serif; font-size:13px; font-weight:bold;">Следующий ⏭</button>
                            </div>
                            <div style="display:flex; align-items:center; gap:8px; flex:1; min-width:180px; max-width:280px;">
                                <span style="font-size:13px; color:#ffd700; font-weight:bold;">🔊 Звук:</span>
                                <input type="range" id="modalVolSlider" min="0" max="100" value="${vol}" style="flex:1; accent-color:#ffd700; cursor:pointer;">
                                <span id="modalVolVal" style="font-size:13px; color:#fff; font-weight:bold; min-width:36px; text-align:right;">${vol}%</span>
                            </div>
                        </div>
                    </div>

                    <!-- Правая часть: Вкладки «🎵 Мой список» и «📂 Общая папка (по алфавиту)» -->
                    <div id="mediaSettingsSidePanel" style="display:flex; flex-direction:column; background:rgba(0,0,0,0.42); border:1.5px solid rgba(212,175,55,0.55); border-radius:10px; padding:12px; max-height:580px; overflow-y:auto;">
                        <!-- Две главные вкладки -->
                        <div style="display:grid; grid-template-columns: 1fr 1fr; gap:6px; margin-bottom:10px;">
                            <button type="button" id="tabMyPlaylistBtn" title="Ваш личный список: здесь вы слушаете, меняете порядок и добавляете новые записи"
                                style="padding:8px 10px; border-radius:8px; cursor:pointer; font-family:'Georgia',serif; font-size:13.5px; font-weight:bold; border:2px solid #ffd700;">
                                🎵 Мой список
                            </button>
                            <button type="button" id="tabSharedFolderBtn" title="Общая папка всех участников (раздельно: Музыка / Песни / Клипы, строго по алфавиту) — можно слушать и скачивать себе"
                                style="padding:8px 10px; border-radius:8px; cursor:pointer; font-family:'Georgia',serif; font-size:13.5px; font-weight:bold; border:2px solid #50fa7b;">
                                📂 Общая папка (для всех)
                            </button>
                        </div>

                        <div id="mediaRightTabBody" style="display:flex; flex-direction:column; flex:1; overflow-y:auto;"></div>
                    </div>
                </div>
            `;

            overlay.appendChild(win);
            document.body.appendChild(overlay);

            this.applyModalLayout();

            if (isBgCapable) {
                document.getElementById('switchToMiniBgBtn').onclick = () => {
                    const idx = this.activeIndex;
                    const cat = this.activeCategory;
                    if (document.fullscreenElement && document.exitFullscreen) {
                        document.exitFullscreen().catch(() => {});
                    }
                    overlay.remove();
                    sessionStorage.removeItem('GORNITSA_MEDIA_WINDOW');
                    this.startBackgroundMusic(cat, idx);
                };
            }

            document.getElementById('modalSettingsToggleBtn').onclick = () => {
                this.modalSettingsOpen = !this.modalSettingsOpen;
                const btn = document.getElementById('modalSettingsToggleBtn');
                if (btn) {
                    btn.innerHTML = `⚙ Списки и Общая папка ${this.modalSettingsOpen ? '▲' : '▼'}`;
                }
                this.applyModalLayout();
            };

            document.getElementById('modalFullscreenToggleBtn').onclick = () => {
                this.toggleModalFullscreen();
            };

            document.getElementById('modalPrevTrackBtn').onclick = () => {
                this.activeSharedOverrideItem = null;
                const prevIdx = this.findNextEnabledIndex(this.activeCategory, this.activeIndex, -1);
                if (prevIdx !== -1) {
                    this.activeIndex = prevIdx;
                    this.renderModalContent();
                }
            };

            document.getElementById('modalNextTrackBtn').onclick = () => {
                this.activeSharedOverrideItem = null;
                const nextIdx = this.findNextEnabledIndex(this.activeCategory, this.activeIndex, 1);
                if (nextIdx !== -1) {
                    this.activeIndex = nextIdx;
                    this.renderModalContent();
                }
            };

            document.getElementById('modalVolSlider').oninput = (e) => {
                this.setVolume(this.activeCategory, e.target.value);
            };

            document.getElementById('tabMyPlaylistBtn').onclick = () => {
                this.modalTab = 'my';
                this.renderModalPlaylistOnly();
            };

            document.getElementById('tabSharedFolderBtn').onclick = () => {
                this.modalTab = 'shared';
                if (SHARED_FOLDER_CATEGORIES.includes(this.activeCategory)) {
                    this.sharedFolderCat = this.activeCategory;
                }
                this.syncFromApi();
                this.renderModalPlaylistOnly();
            };

            document.getElementById('modalMediaHelpBtn').onclick = () => {
                this.openMediaHelpModal();
            };

            document.getElementById('modalPlayerGuideBtn').onclick = () => {
                this.openPlayerGuideModal();
            };

            document.getElementById('closeMediaModalBtn').onclick = () => {
                FairyTaleSynth.stop();
                if (document.fullscreenElement && document.exitFullscreen) {
                    document.exitFullscreen().catch(() => {});
                }
                overlay.remove();
                sessionStorage.removeItem('GORNITSA_MEDIA_WINDOW');
            };

            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) {
                    FairyTaleSynth.stop();
                    if (document.fullscreenElement && document.exitFullscreen) {
                        document.exitFullscreen().catch(() => {});
                    }
                    overlay.remove();
                    sessionStorage.removeItem('GORNITSA_MEDIA_WINDOW');
                }
            });

            this.renderModalContent();
            if (this.apiSyncPromise && !this.apiSyncReady) {
                this.apiSyncPromise.then(() => {
                    if (document.getElementById('gornitsaMediaModal') !== overlay ||
                        this.activeCategory !== openedCategory) return;
                    this.renderModalPlaylistOnly();
                });
            }
        },

        renderModalPlayerOnly: async function () {
            const list = this.library[this.activeCategory] || [];
            const playerBox = document.getElementById('mediaPlayerContainer');
            if (!playerBox) return;

            let currentItem = this.activeSharedOverrideItem || list[this.activeIndex];
            if (!this.activeSharedOverrideItem) {
                if (!currentItem || currentItem.disabled) {
                    const nextEnabled = this.findNextEnabledIndex(this.activeCategory, this.activeIndex, 0);
                    if (nextEnabled !== -1) {
                        this.activeIndex = nextEnabled;
                        currentItem = list[this.activeIndex];
                    } else {
                        currentItem = null;
                    }
                }
            }

            playerBox.innerHTML = await this.buildPlayerHTML(currentItem, this.activeCategory);

            const mediaEl = document.getElementById('modalActiveMediaEl');
            if (mediaEl) {
                mediaEl.volume = this.getVolume(this.activeCategory) / 100;
                mediaEl.onended = () => {
                    this.activeSharedOverrideItem = null;
                    const nextIdx = this.findNextEnabledIndex(this.activeCategory, this.activeIndex, 1);
                    if (nextIdx !== -1) {
                        this.activeIndex = nextIdx;
                        this.renderModalContent();
                    }
                };
            }
        },

        updateTabButtonsStyle: function () {
            const myBtn = document.getElementById('tabMyPlaylistBtn');
            const shBtn = document.getElementById('tabSharedFolderBtn');
            if (!myBtn || !shBtn) return;

            if (this.modalTab === 'my') {
                myBtn.style.background = 'linear-gradient(to bottom, #9b6c1b, #61410b)';
                myBtn.style.color = '#ffffff';
                myBtn.style.boxShadow = '0 0 10px rgba(255, 215, 0, 0.55)';

                shBtn.style.background = 'rgba(27, 94, 32, 0.35)';
                shBtn.style.color = '#bbf7d0';
                shBtn.style.boxShadow = 'none';
            } else {
                shBtn.style.background = 'linear-gradient(to bottom, #1f6e38, #124522)';
                shBtn.style.color = '#ffffff';
                shBtn.style.boxShadow = '0 0 10px rgba(80, 250, 123, 0.5)';

                myBtn.style.background = 'rgba(122, 82, 48, 0.35)';
                myBtn.style.color = '#ffe599';
                myBtn.style.boxShadow = 'none';
            }
        },

        renderModalPlaylistOnly: function () {
            this.updateTabButtonsStyle();
            const body = document.getElementById('mediaRightTabBody');
            if (!body) return;

            if (this.modalTab === 'shared') {
                this.renderSharedFolderTab(body);
            } else {
                this.renderMyPlaylistTab(body);
            }
        },

        renderMyPlaylistTab: function (body) {
            const list = this.library[this.activeCategory] || [];
            const meta = CATEGORY_META[this.activeCategory] || CATEGORY_META.gramophone;
            const canShareFolder = SHARED_FOLDER_CATEGORIES.includes(this.activeCategory);

            body.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:6px; flex-wrap:wrap;">
                    <span style="font-size:13px; color:#ffd700; font-weight:bold;">
                        Ваш список (${meta.folderLabel}): ${list.length} шт.
                    </span>
                    <button type="button" id="sortMyListAlphaBtn" title="Расставить все записи в вашем списке по алфавиту (А → Я)"
                        style="background:#3b2312; color:#ffd700; border:1px solid #d4af37; border-radius:6px; padding:3px 9px; cursor:pointer; font-size:12px; font-weight:bold; font-family:'Georgia',serif;">
                        🔤 По алфавиту (А→Я)
                    </button>
                </div>

                <div style="font-size:11.5px; color:#d8c39e; background:rgba(255,255,255,0.04); padding:6px 8px; border-radius:6px; margin-bottom:8px; border-left:3px solid #d4af37;">
                    💡 Нажмите на название, чтобы включить. Кнопки <b>⬆/⬇</b> меняют очередь, а <b>👁 Вкл / 🙈 Скрыт</b> временно отключают надоевшую запись.
                </div>

                <div id="myPlaylistItemsBox" style="display:flex; flex-direction:column; gap:5px; max-height:220px; overflow-y:auto; padding-right:4px; margin-bottom:10px;"></div>

                <!-- Форма добавления новой ссылки или файла с ПК -->
                <div style="padding:10px; background:rgba(255, 248, 230, 0.06); border:1.5px solid rgba(212,175,55,0.45); border-radius:9px; display:flex; flex-direction:column; gap:7px;">
                    <div style="font-size:13px; font-weight:bold; color:#ffd700;">
                        ➕ Добавить в «${meta.folderLabel}»
                    </div>

                    <input type="text" id="newMediaTitleInput" placeholder="Название (например: Ирина Круг — Снег)"
                        title="Введите понятное название, чтобы запись было легко найти по алфавиту"
                        style="width:100%; box-sizing:border-box; padding:6px 9px; border-radius:6px; border:1px solid #d4af37; background:#fffdf7; color:#000000; font-family:'Georgia',serif; font-size:13px;">

                    <input type="url" id="newMediaUrlInput" placeholder="Вставьте ссылку (YouTube, ВК Видео, Rutube, .mp3, .mp4)"
                        title="Поддерживаются ссылки с YouTube, ВК Видео (vk.com / vkvideo.ru), Rutube, Google Диска и прямые ссылки .mp3 / .mp4"
                        style="width:100%; box-sizing:border-box; padding:6px 9px; border-radius:6px; border:1px solid #d4af37; background:#fffdf7; color:#000000; font-family:'Georgia',serif; font-size:13px;">

                    ${canShareFolder ? `
                        <div style="display:flex; flex-direction:column; gap:4px; background:rgba(0,0,0,0.32); padding:7px 9px; border-radius:7px; border:1px solid rgba(212,175,55,0.3);">
                            <label style="display:flex; align-items:flex-start; gap:7px; cursor:pointer; font-size:12px; color:#bbf7d0;"
                                title="Ссылка добавится в ваш личный список И автоматически попадёт в Общую папку (по алфавиту), чтобы другие участники тоже могли слушать и скачивать">
                                <input type="radio" name="mediaShareMode" value="shared" checked style="margin-top:2px; accent-color:#22c55e;">
                                <span><b>🌐 Себе и в Общую папку</b> — слушать самому и поделиться со всеми (попадёт в общую папку «${meta.folderLabel}» по алфавиту)</span>
                            </label>
                            <label style="display:flex; align-items:flex-start; gap:7px; cursor:pointer; font-size:12px; color:#ffe599;"
                                title="Ссылка сохранится ТОЛЬКО в вашем личном списке. В Общую папку для других она отправлена не будет">
                                <input type="radio" name="mediaShareMode" value="private" style="margin-top:2px; accent-color:#ffd700;">
                                <span><b>🔒 Только себе</b> — сохранить только в свой личный список (без отправки в Общую папку)</span>
                            </label>
                        </div>
                    ` : ''}

                    <div style="display:flex; gap:6px; flex-wrap:wrap;">
                        <button type="button" id="addMediaLinkBtn" title="Сохранить ссылку и сразу включить в плеере"
                            style="flex:1; min-width:140px; background:linear-gradient(to bottom, #9b6c1b, #61410b); color:#fff; border:1.5px solid #ffd700; padding:7px 10px; border-radius:7px; cursor:pointer; font-family:'Georgia',serif; font-size:13px; font-weight:bold;">
                            ✅ Добавить ссылку
                        </button>
                        <label title="Загрузить аудио (.mp3) или видео (.mp4) файл с вашего компьютера (хранится только у вас в браузере)"
                            style="flex:1; min-width:140px; background:linear-gradient(to bottom, #1f5c33, #123b1d); color:#fff; border:1.5px solid #50fa7b; padding:7px 10px; border-radius:7px; cursor:pointer; font-size:12.5px; font-weight:bold; text-align:center;">
                            📂 Файл с ПК (только себе)
                            <input type="file" accept="video/*,audio/*" style="display:none;" id="localMediaFilePicker">
                        </label>
                    </div>
                </div>
            `;

            document.getElementById('sortMyListAlphaBtn').onclick = () => {
                this.sortCategoryAlphabetically(this.activeCategory);
                this.renderModalPlaylistOnly();
                this.showToast('🔤 Ваш список отсортирован по алфавиту');
            };

            document.getElementById('addMediaLinkBtn').onclick = () => {
                const titleInput = document.getElementById('newMediaTitleInput');
                const urlInput = document.getElementById('newMediaUrlInput');
                const rawUrl = (urlInput.value || '').trim();
                const rawTitle = (titleInput.value || '').trim();

                if (!rawUrl) {
                    this.showToast('⚠️ Вставьте ссылку в поле выше.', true);
                    urlInput.focus();
                    return;
                }
                if (!/^https?:\/\//i.test(rawUrl)) {
                    this.showToast('⚠️ Ссылка должна начинаться с http:// или https://', true);
                    urlInput.focus();
                    return;
                }

                const modeEl = document.querySelector('input[name="mediaShareMode"]:checked');
                const shareToCommon = canShareFolder ? (!modeEl || modeEl.value === 'shared') : false;
                const finalTitle = rawTitle || this.buildDefaultTitleFromUrl(rawUrl, this.activeCategory);

                this.addItem(this.activeCategory, finalTitle, rawUrl, null, {
                    shareToCommonFolder: shareToCommon
                });
                this.activeSharedOverrideItem = null;
                this.activeIndex = 0;
                this.renderModalContent();

                if (shareToCommon) {
                    this.showToast(`✅ Добавлено вам и отправлено в Общую папку (${meta.folderLabel})`);
                } else {
                    this.showToast('🔒 Добавлено только в ваш личный список');
                }
            };

            document.getElementById('localMediaFilePicker').onchange = async (ev) => {
                const file = ev.target.files && ev.target.files[0];
                if (!file) return;
                const titleInput = document.getElementById('newMediaTitleInput');
                const customTitle = titleInput ? (titleInput.value || '').trim() : '';
                await this.addUploadedFile(this.activeCategory, file, customTitle);
                this.activeSharedOverrideItem = null;
                this.activeIndex = 0;
                this.renderModalContent();
                this.showToast('📂 Файл с компьютера сохранён в ваш личный список');
            };

            const listBox = document.getElementById('myPlaylistItemsBox');
            if (list.length === 0) {
                listBox.innerHTML = `<div style="padding:14px 8px; color:#ffe599; text-align:center; font-size:13px;">Список пуст. Добавьте ссылку ниже или скачайте из «📂 Общая папка».</div>`;
                return;
            }

            list.forEach((item, idx) => {
                const isAct = (!this.activeSharedOverrideItem && idx === this.activeIndex && !item.disabled);
                const row = document.createElement('div');
                row.style.cssText = `
                    padding: 7px 9px; border-radius: 7px;
                    background: ${isAct ? 'linear-gradient(to right, #7a5230, #4a301a)' : 'rgba(255,255,255,0.06)'};
                    border: 1px solid ${isAct ? '#ffd700' : 'rgba(212,175,55,0.25)'};
                    color: ${isAct ? '#fff' : '#f4e8d1'};
                    opacity: ${item.disabled ? '0.52' : '1'};
                    font-size: 13px; display: flex; justify-content: space-between; align-items: center; gap: 5px;
                `;

                const titlePart = document.createElement('div');
                titlePart.style.cssText = `
                    flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer;
                    text-decoration: ${item.disabled ? 'line-through' : 'none'};
                `;
                const badge = item.source === 'builtin' ? '🎻' : (item.source === 'youtube' ? '🎬' : (item.source === 'vk' ? '🔵' : (item.source === 'rutube' ? '📺' : '🎞')));
                titlePart.textContent = `${idx + 1}. ${badge} ${item.title}`;
                titlePart.title = item.disabled
                    ? 'Временно закрыт (нажмите 🙈 справа, чтобы включить)'
                    : `${item.title} — нажмите для воспроизведения`;
                titlePart.onclick = () => {
                    if (item.disabled) {
                        item.disabled = false;
                        this.save();
                    }
                    this.activeSharedOverrideItem = null;
                    this.activeIndex = idx;
                    this.renderModalContent();
                };

                const btnGroup = document.createElement('div');
                btnGroup.style.cssText = 'display:flex; gap:3px; flex-shrink:0; align-items:center;';

                const upBtn = document.createElement('button');
                upBtn.textContent = '⬆';
                upBtn.title = 'Переместить выше';
                upBtn.disabled = (idx === 0);
                upBtn.style.cssText = 'background:#3b2312; color:#ffd700; border:1px solid #8b5a2b; border-radius:4px; padding:2px 5px; cursor:pointer; font-size:11px;';
                upBtn.onclick = (e) => {
                    e.stopPropagation();
                    if (this.moveItem(this.activeCategory, idx, -1)) {
                        this.renderModalPlaylistOnly();
                    }
                };

                const downBtn = document.createElement('button');
                downBtn.textContent = '⬇';
                downBtn.title = 'Переместить ниже';
                downBtn.disabled = (idx === list.length - 1);
                downBtn.style.cssText = 'background:#3b2312; color:#ffd700; border:1px solid #8b5a2b; border-radius:4px; padding:2px 5px; cursor:pointer; font-size:11px;';
                downBtn.onclick = (e) => {
                    e.stopPropagation();
                    if (this.moveItem(this.activeCategory, idx, 1)) {
                        this.renderModalPlaylistOnly();
                    }
                };

                const disableBtn = document.createElement('button');
                disableBtn.innerHTML = item.disabled ? '🙈 Скрыт' : '👁 Вкл';
                disableBtn.title = item.disabled
                    ? 'Нажмите, чтобы снова включить запись в очередь'
                    : 'Временно скрыть (пропускать при проигрывании)';
                disableBtn.style.cssText = `
                    background: ${item.disabled ? '#520f04' : '#1b5e20'};
                    color: ${item.disabled ? '#ffccbc' : '#fff'};
                    border: 1px solid #d4af37; border-radius: 4px; padding: 2px 6px; cursor: pointer; font-size: 11px;
                `;
                disableBtn.onclick = (e) => {
                    e.stopPropagation();
                    const nowDisabled = this.toggleItemDisabled(this.activeCategory, idx);
                    if (nowDisabled && idx === this.activeIndex) {
                        const nextIdx = this.findNextEnabledIndex(this.activeCategory, idx, 1);
                        this.activeIndex = nextIdx !== -1 ? nextIdx : 0;
                        this.renderModalContent();
                    } else {
                        this.renderModalPlaylistOnly();
                    }
                };

                const delBtn = document.createElement('button');
                delBtn.textContent = '🗑';
                delBtn.title = 'Удалить из вашего личного списка';
                delBtn.style.cssText = 'background:#4a1212; color:#ffb4ab; border:1px solid #8b5a2b; border-radius:4px; padding:2px 5px; cursor:pointer; font-size:11px;';
                delBtn.onclick = (e) => {
                    e.stopPropagation();
                    this.removeItem(this.activeCategory, idx);
                    if (this.activeIndex >= (this.library[this.activeCategory] || []).length) {
                        this.activeIndex = 0;
                    }
                    this.renderModalContent();
                };

                btnGroup.appendChild(upBtn);
                btnGroup.appendChild(downBtn);
                btnGroup.appendChild(disableBtn);
                btnGroup.appendChild(delBtn);

                row.appendChild(titlePart);
                row.appendChild(btnGroup);
                listBox.appendChild(row);
            });
        },

        buildDefaultTitleFromUrl: function (url, category) {
            const meta = CATEGORY_META[category] || CATEGORY_META.gramophone;
            try {
                const u = new URL(url);
                const lastSeg = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
                if (lastSeg && !/^(watch|shorts|embed)$/i.test(lastSeg)) {
                    return lastSeg.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ');
                }
                const v = u.searchParams.get('v');
                if (v) return `${meta.folderLabel} (YouTube: ${v})`;
                return `${meta.folderLabel} — ${u.hostname}`;
            } catch (e) {
                return `${meta.folderLabel} — Запись`;
            }
        },

        matchesLetterGroup: function (title, groupCode) {
            if (!groupCode || groupCode === 'ALL') return true;
            const first = String(title || '').trim().charAt(0).toUpperCase();
            if (!first) return false;
            if (groupCode === 'A-Z') return /^[A-Z0-9]/.test(first);
            const ranges = {
                'А-Ж': /^[АБВГДЕЁЖ]/,
                'З-О': /^[ЗИЙКЛМНО]/,
                'П-Ф': /^[ПРСТУФ]/,
                'Х-Я': /^[ХЦЧШЩЪЫЬЭЮЯ]/
            };
            const rx = ranges[groupCode];
            return rx ? rx.test(first) : true;
        },

        renderSharedFolderTab: function (body) {
            const folderCat = this.sharedFolderCat || 'gramophone';
            const allShared = (this.sharedLibrary[folderCat] || []).slice().sort(compareByAlphabet);
            const q = (this.sharedSearchQuery || '').trim().toLowerCase();
            const letterFilter = this.sharedLetterFilter || 'ALL';

            const filtered = allShared.filter(item => {
                if (q && !String(item.title || '').toLowerCase().includes(q)) return false;
                if (!this.matchesLetterGroup(item.title, letterFilter)) return false;
                return true;
            });

            body.innerHTML = `
                <!-- 3 раздельные общие папки: Музыка / Песни / Клипы -->
                <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap:5px; margin-bottom:8px;">
                    ${SHARED_FOLDER_CATEGORIES.map(catKey => {
                        const m = CATEGORY_META[catKey];
                        const count = (this.sharedLibrary[catKey] || []).length;
                        const active = (catKey === folderCat);
                        return `
                            <button type="button" class="gsc-shared-cat-btn" data-cat="${catKey}"
                                title="Открыть общую папку «${m.folderLabel}» (все записи по алфавиту)"
                                style="padding:6px 6px; border-radius:7px; cursor:pointer; font-family:'Georgia',serif; font-size:12.5px; font-weight:bold;
                                background:${active ? '#ffe599' : 'rgba(255,255,255,0.08)'};
                                color:${active ? '#000000' : '#f4e8d1'};
                                border:1.5px solid ${active ? '#ffd700' : 'rgba(212,175,55,0.35)'};">
                                ${m.folderLabel} (${count})
                            </button>
                        `;
                    }).join('')}
                </div>

                <div style="font-size:11.5px; color:#bbf7d0; background:rgba(27,94,32,0.28); padding:6px 9px; border-radius:6px; margin-bottom:8px; border-left:3px solid #50fa7b; line-height:1.45;">
                    📂 <b>Общая папка (по алфавиту А → Я):</b> сюда попадают все записи, которыми поделились участники.<br>
                    Нажмите <b>▶</b> чтобы послушать/посмотреть, <b>⬇ Себе</b> — забрать в свой список, <b>🔗 / 💾</b> — скопировать или скачать ссылку.
                </div>

                <!-- Поиск и быстрый алфавитный указатель -->
                <div style="display:flex; gap:6px; margin-bottom:6px; align-items:center;">
                    <input type="text" id="sharedFolderSearchInput" value="${this.sharedSearchQuery.replace(/"/g, '&quot;')}"
                        placeholder="🔍 Поиск по названию в папке..."
                        title="Введите слово или первые буквы названия"
                        style="flex:1; padding:5px 9px; border-radius:6px; border:1px solid #d4af37; background:#fffdf7; color:#000000; font-family:'Georgia',serif; font-size:12.5px;">
                    <button type="button" id="sharedRefreshBtn" title="Обновить список из Общей папки"
                        style="background:#3b2312; color:#ffd700; border:1px solid #d4af37; border-radius:6px; padding:5px 8px; cursor:pointer; font-size:12px;">🔄</button>
                </div>

                <div style="display:flex; gap:4px; flex-wrap:wrap; margin-bottom:8px;">
                    ${['ALL', 'А-Ж', 'З-О', 'П-Ф', 'Х-Я', 'A-Z'].map(code => {
                        const isSel = (letterFilter === code);
                        const label = code === 'ALL' ? 'Все (А-Я)' : code;
                        return `
                            <button type="button" class="gsc-letter-btn" data-letter="${code}"
                                title="Показать записи на буквы: ${label}"
                                style="padding:2px 7px; border-radius:5px; cursor:pointer; font-size:11px; font-weight:bold;
                                background:${isSel ? '#ffd700' : 'rgba(255,255,255,0.08)'};
                                color:${isSel ? '#000000' : '#f4e8d1'};
                                border:1px solid rgba(212,175,55,0.4);">
                                ${label}
                            </button>
                        `;
                    }).join('')}
                </div>

                <div id="sharedFolderItemsBox" style="display:flex; flex-direction:column; gap:6px; max-height:330px; overflow-y:auto; padding-right:4px;"></div>
            `;

            body.querySelectorAll('.gsc-shared-cat-btn').forEach(btn => {
                btn.onclick = () => {
                    this.sharedFolderCat = btn.getAttribute('data-cat');
                    this.sharedLetterFilter = 'ALL';
                    this.renderSharedFolderTab(body);
                };
            });

            body.querySelectorAll('.gsc-letter-btn').forEach(btn => {
                btn.onclick = () => {
                    this.sharedLetterFilter = btn.getAttribute('data-letter');
                    this.renderSharedFolderTab(body);
                };
            });

            const searchInput = document.getElementById('sharedFolderSearchInput');
            if (searchInput) {
                searchInput.oninput = (e) => {
                    this.sharedSearchQuery = e.target.value;
                    this.renderSharedFolderTab(body);
                    const restored = document.getElementById('sharedFolderSearchInput');
                    if (restored) {
                        restored.focus();
                        restored.setSelectionRange(restored.value.length, restored.value.length);
                    }
                };
            }

            const refreshBtn = document.getElementById('sharedRefreshBtn');
            if (refreshBtn) {
                refreshBtn.onclick = async () => {
                    await this.syncFromApi();
                    this.renderSharedFolderTab(body);
                    this.showToast('🔄 Общая папка обновлена');
                };
            }

            const itemsBox = document.getElementById('sharedFolderItemsBox');
            if (filtered.length === 0) {
                itemsBox.innerHTML = `<div style="padding:18px 10px; color:#ffe599; text-align:center; font-size:13px;">В этой папке по выбранному фильтру пока нет записей.</div>`;
                return;
            }

            filtered.forEach((item, idx) => {
                const alreadyMine = this.isUrlInMyList(folderCat, item.url);
                const isPlayingNow = Boolean(this.activeSharedOverrideItem && this.activeSharedOverrideItem.url === item.url);
                const badge = item.source === 'builtin' ? '🎻' : (item.source === 'youtube' ? '🎬' : (item.source === 'vk' ? '🔵' : (item.source === 'rutube' ? '📺' : '🎞')));

                const row = document.createElement('div');
                row.style.cssText = `
                    padding: 7px 9px; border-radius: 7px;
                    background: ${isPlayingNow ? 'linear-gradient(to right, #1f6e38, #124522)' : 'rgba(255,255,255,0.06)'};
                    border: 1px solid ${isPlayingNow ? '#50fa7b' : 'rgba(212,175,55,0.28)'};
                    color: #f4e8d1; font-size: 13px;
                    display: flex; flex-direction: column; gap: 5px;
                `;

                const topLine = document.createElement('div');
                topLine.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:6px;';

                const titleEl = document.createElement('div');
                titleEl.style.cssText = 'flex:1; font-weight:bold; color:#fffdf7; cursor:pointer; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;';
                titleEl.textContent = `${idx + 1}. ${badge} ${item.title}`;
                titleEl.title = `${item.title}\nНажмите, чтобы прослушать или посмотреть прямо сейчас`;
                titleEl.onclick = () => {
                    this.activeSharedOverrideItem = item;
                    this.renderModalPlayerOnly();
                    this.renderSharedFolderTab(body);
                };

                topLine.appendChild(titleEl);

                const actionsLine = document.createElement('div');
                actionsLine.style.cssText = 'display:flex; gap:5px; flex-wrap:wrap; align-items:center;';

                const playBtn = document.createElement('button');
                playBtn.textContent = isPlayingNow ? '🔊 Играет' : '▶ Слушать';
                playBtn.title = 'Прослушать или посмотреть эту запись прямо сейчас в плеере';
                playBtn.style.cssText = 'background:#4a2c14; color:#ffd700; border:1px solid #d4af37; border-radius:5px; padding:3px 8px; cursor:pointer; font-size:11.5px; font-weight:bold;';
                playBtn.onclick = () => {
                    this.activeSharedOverrideItem = item;
                    this.renderModalPlayerOnly();
                    this.renderSharedFolderTab(body);
                };

                const takeBtn = document.createElement('button');
                takeBtn.textContent = alreadyMine ? '✅ В моём списке' : '⬇ Скачать себе';
                takeBtn.title = alreadyMine
                    ? 'Эта запись уже добавлена в ваш личный список'
                    : 'Добавить эту запись в ваш личный список для постоянного прослушивания';
                takeBtn.style.cssText = alreadyMine
                    ? 'background:rgba(80,250,123,0.18); color:#bbf7d0; border:1px solid #50fa7b; border-radius:5px; padding:3px 8px; cursor:pointer; font-size:11.5px;'
                    : 'background:#1b5e20; color:#ffffff; border:1px solid #50fa7b; border-radius:5px; padding:3px 8px; cursor:pointer; font-size:11.5px; font-weight:bold;';
                takeBtn.onclick = () => {
                    if (this.downloadFromSharedToMine(folderCat, item)) {
                        this.renderSharedFolderTab(body);
                    }
                };

                const copyBtn = document.createElement('button');
                copyBtn.textContent = '🔗 Ссылка';
                copyBtn.title = 'Скопировать ссылку в буфер обмена';
                copyBtn.style.cssText = 'background:#2b3a55; color:#e0ecff; border:1px solid #8ab4f8; border-radius:5px; padding:3px 8px; cursor:pointer; font-size:11.5px;';
                copyBtn.onclick = () => this.copyLinkToClipboard(item);

                const dlBtn = document.createElement('button');
                dlBtn.textContent = '💾 Скачать';
                dlBtn.title = 'Скачать медиафайл или текстовый файл со ссылкой на компьютер';
                dlBtn.style.cssText = 'background:#5c3512; color:#ffe599; border:1px solid #d4af37; border-radius:5px; padding:3px 8px; cursor:pointer; font-size:11.5px;';
                dlBtn.onclick = () => this.downloadItemOrLinkFile(item);

                actionsLine.appendChild(playBtn);
                actionsLine.appendChild(takeBtn);
                actionsLine.appendChild(copyBtn);
                actionsLine.appendChild(dlBtn);

                row.appendChild(topLine);
                row.appendChild(actionsLine);
                itemsBox.appendChild(row);
            });
        },

        openMediaHelpModal: function () {
            let existing = document.getElementById('gornitsaMediaHelpModal');
            if (existing) existing.remove();

            const overlay = document.createElement('div');
            overlay.id = 'gornitsaMediaHelpModal';
            overlay.style.cssText = `
                position: fixed; inset: 0; z-index: 11500;
                background: rgba(10, 5, 2, 0.85);
                display: flex; align-items: center; justify-content: center;
                padding: 14px; font-family: 'Georgia', serif;
                backdrop-filter: blur(3px);
            `;

            const box = document.createElement('div');
            box.style.cssText = `
                width: min(860px, 96vw); max-height: 90vh;
                background: #f6f3ea; color: #000000;
                border: 4px solid #6e4726; outline: 2px solid #d4af37;
                border-radius: 14px;
                display: flex; flex-direction: column; overflow: hidden;
                box-shadow: 0 22px 65px rgba(0, 0, 0, 0.95);
            `;

            box.innerHTML = `
                <div style="padding:12px 20px; background:linear-gradient(to bottom, #422611, #241307); border-bottom:2px solid #d4af37; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-shrink:0;">
                    <div style="font-size:18px; font-weight:bold; color:#ffd700;">
                        ❓ Справка: ресурсы, способы скачивания и ограничения
                    </div>
                    <button type="button" id="closeMediaHelpTopBtn" title="Закрыть справку"
                        style="background:linear-gradient(to bottom, #8b0000, #500000); color:#ffffff; border:1.5px solid #ffd700; border-radius:7px; padding:5px 13px; cursor:pointer; font-family:'Georgia',serif; font-size:13.5px; font-weight:bold;">
                        ✖ Закрыть
                    </button>
                </div>

                <div style="padding:18px 24px; overflow-y:auto; flex:1; line-height:1.6; font-size:15px; color:#000000;">
                    <div style="background:#ebe6d9; border-left:4px solid #6e4726; padding:10px 14px; border-radius:6px; margin-bottom:16px;">
                        <b>Коротко о главном:</b> в плеере есть два раздела — <b>«🎵 Мой список»</b> (ваш личный плейлист) и <b>«📂 Общая папка (для всех)»</b>, где все записи разложены по алфавиту (<b>А → Я</b>) в трёх папках: <b>📻 Музыка</b>, <b>🐈 Песни</b> и <b>🪞 Клипы</b>.
                    </div>

                    <h3 style="margin:0 0 8px 0; font-size:17px; color:#000000; border-bottom:2px solid #b8ad96; padding-bottom:4px;">
                        1. Что и откуда можно брать (Ресурсы для ссылок и файлов)
                    </h3>
                    <ul style="margin:0 0 16px 0; padding-left:22px;">
                        <li style="margin-bottom:6px;"><b>YouTube (<code>youtube.com</code>, <code>youtu.be</code>, <code>shorts</code>):</b> музыкальные композиции, песни, видеоклипы, концерты и плейлисты. Копируйте обычную ссылку из адресной строки браузера.</li>
                        <li style="margin-bottom:6px;"><b>ВК Видео (<code>vk.com/video...</code>, <code>vkvideo.ru</code>, <code>vk.com/clip...</code>):</b> клипы и песни из открытых видеозаписей ВКонтакте.</li>
                        <li style="margin-bottom:6px;"><b>Rutube (<code>rutube.ru/video/...</code>, <code>shorts</code>):</b> видеоклипы, песни и концерты с Rutube.</li>
                        <li style="margin-bottom:6px;"><b>Google Диск (<code>drive.google.com/file/d/...</code>):</b> ваши аудио- или видеофайлы на Google Диске (в настройках файла должен быть включён доступ <i>«Все, у кого есть ссылка»</i>).</li>
                        <li style="margin-bottom:6px;"><b>Открытые медиа-архивы и сайты (<code>Archive.org</code>, <code>Pexels.com</code> и др.):</b> любые прямые ссылки, заканчивающиеся на <code>.mp3</code>, <code>.wav</code>, <code>.ogg</code>, <code>.m4a</code> (аудио) или <code>.mp4</code>, <code>.webm</code> (видео).</li>
                        <li style="margin-bottom:6px;"><b>Файлы с вашего компьютера (ПК / ноутбука):</b> готовые аудиофайлы (<code>.mp3</code>, <code>.wav</code>, <code>.ogg</code>, <code>.m4a</code>, <code>.flac</code>) и видеофайлы (<code>.mp4</code>, <code>.webm</code>).</li>
                    </ul>

                    <h3 style="margin:0 0 8px 0; font-size:17px; color:#000000; border-bottom:2px solid #b8ad96; padding-bottom:4px;">
                        2. Способы добавления и скачивания — как это сделать
                    </h3>
                    <ol style="margin:0 0 16px 0; padding-left:22px;">
                        <li style="margin-bottom:8px;">
                            <b>Добавить ссылку с сайта (для себя или для всех):</b><br>
                            • Откройте нужный ролик или мелодию на YouTube, ВК Видео, Rutube или другом сайте и скопируйте ссылку из адресной строки (<code>Ctrl + C</code>).<br>
                            • В окне плеера на вкладке <b>«🎵 Мой список»</b> вставьте ссылку в поле <b>«Вставьте ссылку...»</b> (<code>Ctrl + V</code>) и впишите понятное название (чтобы легко находить по алфавиту).<br>
                            • Выберите режим: <b>«🌐 Себе и в Общую папку»</b> (попадёт и к вам, и в Общую папку для всех) или <b>«🔒 Только себе»</b> (останется только у вас).<br>
                            • Нажмите <b>«✅ Добавить ссылку»</b>.
                        </li>
                        <li style="margin-bottom:8px;">
                            <b>Взять готовую запись из Общей папки себе в плейлист:</b><br>
                            • Откройте вкладку <b>«📂 Общая папка (для всех)»</b> и выберите нужный раздел: <b>📻 Музыка</b>, <b>🐈 Песни</b> или <b>🪞 Клипы</b>.<br>
                            • Найдите запись по алфавиту (<b>А → Я</b>), через строку поиска или кнопки букв (<code>А-Ж</code>, <code>З-О</code>, <code>П-Ф</code>, <code>Х-Я</code>, <code>A-Z</code>).<br>
                            • Нажмите <b>«▶ Слушать»</b> для проверки или <b>«⬇ Скачать себе»</b>, чтобы добавить запись в свой постоянный список.
                        </li>
                        <li style="margin-bottom:8px;">
                            <b>Скачать файл или ссылку на свой компьютер:</b><br>
                            • Кнопка <b>«🔗 Ссылка»</b> — копирует интернет-адрес в буфер обмена.<br>
                            • Кнопка <b>«💾 Скачать»</b> — если это прямой файл (<code>.mp3</code> / <code>.mp4</code>), он сразу скачается на ваш компьютер; если это ссылка на YouTube / ВК / Rutube, сохранится готовый текстовый файл <code>.txt</code> с названием и ссылкой.
                        </li>
                        <li style="margin-bottom:6px;">
                            <b>Загрузить свой файл с компьютера:</b><br>
                            • Нажмите <b>«📂 Файл с ПК (только себе)»</b> и выберите аудио или видео на диске. Файл сохранится в памяти вашего браузера и будет доступен только вам.
                        </li>
                    </ol>

                    <h3 style="margin:0 0 8px 0; font-size:17px; color:#000000; border-bottom:2px solid #b8ad96; padding-bottom:4px;">
                        3. Ограничения и важные правила
                    </h3>
                    <ul style="margin:0; padding-left:22px;">
                        <li style="margin-bottom:6px;"><b>Локальные пути с диска (<code>C:\...</code>) не вставляются в поле ссылок:</b> браузер запрещает сайтам открывать файлы по пути на диске. Для файлов с компьютера используйте только кнопку <b>«📂 Файл с ПК (только себе)»</b>.</li>
                        <li style="margin-bottom:6px;"><b>Запрет автора ролика:</b> если автор на YouTube, ВК Видео или Rutube запретил показ видео на сторонних сайтах или закрыл доступ (<i>«Видео недоступно»</i>), встроенный плеер его не запустит — выберите другой ролик с этой же композицией.</li>
                        <li style="margin-bottom:6px;"><b>Закрытые страницы соцсетей и стримингов:</b> ссылки на закрытые группы ВК, Яндекс.Музыку или Spotify без прямого потока <code>.mp3</code> / <code>.mp4</code> сохранятся в списке как ссылка, но встроенный плеер не сможет проиграть саму страницу.</li>
                        <li style="margin-bottom:6px;"><b>Технические лимиты:</b> ссылка должна начинаться с <code>http://</code> или <code>https://</code> (до 2048 символов), название — до 500 символов. В Общую папку можно добавлять до 20 ссылок за 10 минут; одинаковые ссылки в одном разделе Общей папки не дублируются.</li>
                        <li style="margin-bottom:6px;"><b>Где хранятся файлы с ПК:</b> загруженные с компьютера <code>.mp3</code> и <code>.mp4</code> хранятся локально в памяти вашего текущего браузера (на сервер не отправляются и другим участникам не видны).</li>
                        <li><b>Просмотр внутри окна:</b> переход на внешние сайты из плеера отключён для удобства — все ролики проигрываются внутри окна Горницы (развернуть можно кнопкой <b>«⛶ На весь экран»</b>).</li>
                    </ul>
                </div>

                <div style="padding:10px 20px; background:#ebe6d9; border-top:1px solid #c9bfa9; display:flex; justify-content:flex-end; flex-shrink:0;">
                    <button type="button" id="closeMediaHelpBottomBtn"
                        style="background:linear-gradient(to bottom, #7a5230, #4a301a); color:#ffd700; border:1.5px solid #d4af37; border-radius:7px; padding:7px 20px; cursor:pointer; font-family:'Georgia',serif; font-size:14px; font-weight:bold;">
                        ✅ Понятно, закрыть справку
                    </button>
                </div>
            `;

            overlay.appendChild(box);
            document.body.appendChild(overlay);

            const closeHelp = () => {
                document.removeEventListener('keydown', onEsc);
                overlay.remove();
            };
            const onEsc = (e) => {
                if (e.key === 'Escape') closeHelp();
            };

            document.getElementById('closeMediaHelpTopBtn').onclick = closeHelp;
            document.getElementById('closeMediaHelpBottomBtn').onclick = closeHelp;
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) closeHelp();
            });
            document.addEventListener('keydown', onEsc);
        },

        openPlayerGuideModal: function () {
            let existing = document.getElementById('gornitsaPlayerGuideModal');
            if (existing) existing.remove();

            const overlay = document.createElement('div');
            overlay.id = 'gornitsaPlayerGuideModal';
            overlay.style.cssText = `
                position: fixed; inset: 0; z-index: 11600;
                background: rgba(6, 18, 28, 0.86);
                display: flex; align-items: center; justify-content: center;
                padding: 14px; font-family: 'Georgia', serif;
                backdrop-filter: blur(3px);
            `;

            const box = document.createElement('div');
            box.style.cssText = `
                width: min(900px, 96vw); max-height: 90vh;
                background: #f6f3ea; color: #000000;
                border: 4px solid #0369a1; outline: 2px solid #38bdf8;
                border-radius: 14px;
                display: flex; flex-direction: column; overflow: hidden;
                box-shadow: 0 22px 65px rgba(0, 0, 0, 0.95);
            `;

            box.innerHTML = `
                <div style="padding:12px 20px; background:linear-gradient(to bottom, #0c4a6e, #082f49); border-bottom:2px solid #38bdf8; display:flex; justify-content:space-between; align-items:center; gap:10px; flex-shrink:0;">
                    <div style="font-size:18px; font-weight:bold; color:#e0f2fe;">
                        📘 Руководство по плееру: порядок загрузки, навигация и кнопки
                    </div>
                    <button type="button" id="closePlayerGuideTopBtn" title="Закрыть руководство"
                        style="background:linear-gradient(to bottom, #8b0000, #500000); color:#ffffff; border:1.5px solid #ffd700; border-radius:7px; padding:5px 13px; cursor:pointer; font-family:'Georgia',serif; font-size:13.5px; font-weight:bold;">
                        ✖ Закрыть
                    </button>
                </div>

                <div style="padding:18px 24px; overflow-y:auto; flex:1; line-height:1.6; font-size:15px; color:#000000;">
                    <div style="background:#e0f2fe; border-left:4px solid #0284c7; padding:10px 14px; border-radius:6px; margin-bottom:16px;">
                        <b>Зачем нужен этот знак вопроса (синий «?»):</b> здесь собрана практическая инструкция — как устроен плеер, в каком порядке лучше загружать медиа, где что лежит и что делает каждая кнопка. Золотой «?» рядом открывает справку по внешним ресурсам и ограничениям.
                    </div>

                    <h3 style="margin:0 0 8px 0; font-size:17px; color:#000000; border-bottom:2px solid #b8ad96; padding-bottom:4px;">
                        1. Где что находится в плеере
                    </h3>
                    <ul style="margin:0 0 16px 0; padding-left:22px;">
                        <li style="margin-bottom:6px;"><b>Левая часть окна:</b> сам проигрыватель (видео, аудио, встроенная мелодия или встроенный плеер YouTube / ВК Видео / Rutube), кнопки <b>«⏮ Предыдущий»</b> / <b>«Следующий ⏭»</b>, ползунок громкости <b>«🔊 Звук»</b> и переключатель размера окна.</li>
                        <li style="margin-bottom:6px;"><b>Правая панель — вкладка «🎵 Мой список»:</b> ваш личный плейлист выбранного раздела. Здесь вы слушаете свои записи, меняете их порядок, скрываете надоевшие и добавляете новые ссылки или файлы с ПК.</li>
                        <li style="margin-bottom:6px;"><b>Правая панель — вкладка «📂 Общая папка (для всех)»:</b> общая библиотека всех участников, разделённая на три отдельные папки — <b>📻 Музыка</b>, <b>🐈 Песни</b> и <b>🪞 Клипы</b>. Внутри каждой папки записи идут по алфавиту (<b>А → Я</b>) с поиском и фильтрами по буквам.</li>
                        <li style="margin-bottom:6px;"><b>Фоновый мини-плеер (внизу слева):</b> компактное окно, в которое можно свернуть музыку, песни или клипы, чтобы продолжать переходить между сценами и страницами сайта.</li>
                    </ul>

                    <h3 style="margin:0 0 8px 0; font-size:17px; color:#000000; border-bottom:2px solid #b8ad96; padding-bottom:4px;">
                        2. В какой последовательности загружать и добавлять медиа
                    </h3>
                    <ol style="margin:0 0 16px 0; padding-left:22px;">
                        <li style="margin-bottom:7px;"><b>Шаг 1 — Выберите нужный раздел:</b> откройте Граммофон (музыка), Кота Баюна (песни) или Волшебное зеркало (клипы), чтобы ссылка попала в нужную категорию.</li>
                        <li style="margin-bottom:7px;"><b>Шаг 2 — Проверьте, не запрещено ли встраивание:</b> если это YouTube, ВК Видео или Rutube, убедитесь, что ролик открыт и автор не заблокировал показ на других сайтах.</li>
                        <li style="margin-bottom:7px;"><b>Шаг 3 — Сначала дайте понятное название:</b> впишите название (например, <i>«Автор — Название трека»</i>) — так его будет проще найти по алфавиту и вам, и другим участникам в Общей папке.</li>
                        <li style="margin-bottom:7px;"><b>Шаг 4 — Вставьте ссылку (<code>https://...</code>) и выберите режим:</b> нажмите <b>«🌐 Себе и в Общую папку»</b>, если хотите поделиться со всеми, либо <b>«🔒 Только себе»</b>, если оставляете запись только для личного списка.</li>
                        <li style="margin-bottom:7px;"><b>Шаг 5 — Нажмите «✅ Добавить ссылку» и проверьте воспроизведение:</b> запись сразу появится вверху вашего списка и запустится в плеере.</li>
                        <li><b>Шаг 6 — Наведите порядок:</b> при желании нажмите <b>«🔤 По алфавиту (А→Я)»</b>, сдвиньте записи кнопками <b>⬆ / ⬇</b> или скройте временно надоевшие через <b>👁 Вкл / 🙈 Скрыт</b>.</li>
                    </ol>

                    <h3 style="margin:0 0 8px 0; font-size:17px; color:#000000; border-bottom:2px solid #b8ad96; padding-bottom:4px;">
                        3. Что означает каждая кнопка в плеере и списках
                    </h3>
                    <ul style="margin:0; padding-left:22px;">
                        <li style="margin-bottom:6px;"><b>🔉 В фон / 🔉 В фоновый режим:</b> сворачивает большое окно в небольшой фоновый плеер внизу слева, чтобы звук или видео продолжали идти во время работы на сайте.</li>
                        <li style="margin-bottom:6px;"><b>⚙ Списки и папка ▲ / ▼:</b> сворачивает или разворачивает правую панель с «Моим списком», формой добавления и «Общей папкой».</li>
                        <li style="margin-bottom:6px;"><b>⛶ Весь экран / ❐ Обычное окно:</b> разворачивает проигрыватель на весь экран или возвращает в обычное окно.</li>
                        <li style="margin-bottom:6px;"><b>Золотой «?»</b> — справка по внешним сайтам, форматам ссылок и ограничениям; <b>Синий «?»</b> — это руководство по работе с плеером и кнопками.</li>
                        <li style="margin-bottom:6px;"><b>✖ Закрыть / ✖:</b> закрывает окно плеера или останавливает фоновый проигрыватель.</li>
                        <li style="margin-bottom:6px;"><b>⏮ Предыдущий / Следующий ⏭:</b> переключает на предыдущую или следующую активную (не скрытую) запись в вашем списке.</li>
                        <li style="margin-bottom:6px;"><b>🔤 По алфавиту (А→Я):</b> сортирует записи в вашем текущем списке по алфавиту.</li>
                        <li style="margin-bottom:6px;"><b>⬆ и ⬇:</b> перемещает выбранную запись выше или ниже по очереди воспроизведения.</li>
                        <li style="margin-bottom:6px;"><b>👁 Вкл / 🙈 Скрыт:</b> временно выключает или снова включает запись в очередь без удаления из списка (скрытые записи пропускаются при автопереключении).</li>
                        <li style="margin-bottom:6px;"><b>🗑:</b> удаляет запись из вашего личного списка.</li>
                        <li style="margin-bottom:6px;"><b>✅ Добавить ссылку:</b> сохраняет введённую ссылку в ваш список (и в Общую папку, если выбран режим «Себе и в Общую папку»).</li>
                        <li style="margin-bottom:6px;"><b>📂 Файл с ПК (только себе):</b> открывает выбор аудио- или видеофайла с вашего компьютера для сохранения в локальной памяти браузера.</li>
                        <li style="margin-bottom:6px;"><b>▶ Слушать / 🔊 Играет:</b> запускает выбранную запись из Общей папки прямо сейчас в плеере.</li>
                        <li style="margin-bottom:6px;"><b>⬇ Скачать себе / ✅ В моём списке:</b> копирует запись из Общей папки в ваш личный плейлист выбранного раздела.</li>
                        <li style="margin-bottom:6px;"><b>🔗 Ссылка:</b> копирует ссылку на запись в буфер обмена.</li>
                        <li><b>💾 Скачать:</b> скачивает прямой медиафайл (<code>.mp3</code> / <code>.mp4</code>) на компьютер либо сохраняет текстовый файл <code>.txt</code> с названием и ссылкой.</li>
                    </ul>
                </div>

                <div style="padding:10px 20px; background:#ebe6d9; border-top:1px solid #c9bfa9; display:flex; justify-content:flex-end; flex-shrink:0;">
                    <button type="button" id="closePlayerGuideBottomBtn"
                        style="background:linear-gradient(to bottom, #0c4a6e, #082f49); color:#e0f2fe; border:1.5px solid #38bdf8; border-radius:7px; padding:7px 20px; cursor:pointer; font-family:'Georgia',serif; font-size:14px; font-weight:bold;">
                        ✅ Понятно, закрыть руководство
                    </button>
                </div>
            `;

            overlay.appendChild(box);
            document.body.appendChild(overlay);

            const closeGuide = () => {
                document.removeEventListener('keydown', onEsc);
                overlay.remove();
            };
            const onEsc = (e) => {
                if (e.key === 'Escape') closeGuide();
            };

            document.getElementById('closePlayerGuideTopBtn').onclick = closeGuide;
            document.getElementById('closePlayerGuideBottomBtn').onclick = closeGuide;
            overlay.addEventListener('click', (e) => {
                if (e.target === overlay) closeGuide();
            });
            document.addEventListener('keydown', onEsc);
        },

        renderModalContent: function () {
            sessionStorage.setItem('GORNITSA_MEDIA_WINDOW', JSON.stringify({
                category: this.activeCategory, index: this.activeIndex
            }));
            this.renderModalPlayerOnly();
            this.renderModalPlaylistOnly();
        }
    };

    GornitsaMedia.init();
    window.GornitsaMedia = GornitsaMedia;
})(window);
