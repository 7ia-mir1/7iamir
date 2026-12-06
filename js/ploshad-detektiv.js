/* === АВТОНОМНЫЙ МОДУЛЬ: ОТКРЫТИЕ ДЕТЕКТИВНОГО АГЕНТСТВА НА ПЛОЩАДИ (ploshad-detektiv.js) === */
(function () {
    function resolveDetectiveUrl() {
        const path = (window.location.pathname || '').replace(/\\/g, '/');
        if (path.includes('/pages/')) {
            return 'detektiv.html';
        }
        return 'detektiv.html';
    }

    function openDetectiveAgency() {
        if (typeof window.openDetectiveModal === 'function') {
            window.openDetectiveModal();
            return;
        }
        if (typeof window.openDetektivModal === 'function') {
            window.openDetektivModal();
            return;
        }
        if (window.GornitsaDetective && typeof window.GornitsaDetective.open === 'function') {
            window.GornitsaDetective.open();
            return;
        }

        const existingModal = document.querySelector('#detektivModal, #detectiveModal, [data-modal="detektiv"], [data-modal="detective"]');
        if (existingModal) {
            existingModal.classList.remove('hidden');
            existingModal.classList.add('open', 'active');
            existingModal.style.display = 'flex';
            return;
        }

        window.location.href = resolveDetectiveUrl();
    }

    function isPloshadScene() {
        const path = (window.location.pathname || '').toLowerCase();
        if (path.endsWith('/ploshad.html') || path === 'ploshad.html') {
            return true;
        }
        const params = new URLSearchParams(window.location.search);
        const locParam = (params.get('loc') || params.get('location') || '').toLowerCase();
        if (locParam === 'ploshad' || locParam === 'square') {
            return true;
        }
        const curLoc = String(window.currentLoc || sessionStorage.getItem('GORNITSA_LAST_LOC') || '').toLowerCase();
        return curLoc === 'ploshad';
    }

    function matchesDetectiveText(el) {
        if (!el) return false;
        const text = (el.textContent || '').trim().toLowerCase();
        if (text.length > 0 && text.length < 120) {
            if (text.includes('детективн') || text.includes('сыскн') || text === 'детектив') {
                return true;
            }
        }
        const aria = (el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('alt') || '').trim().toLowerCase();
        if (aria.includes('детективн') || aria.includes('сыскн') || aria.includes('детектив')) {
            return true;
        }
        return false;
    }

    function isDetectiveTarget(el) {
        if (!el || typeof el.closest !== 'function') return false;
        const match = el.closest(
            '[data-action*="detektiv"], [data-action*="detective"], ' +
            '[data-target*="detektiv"], [data-target*="detective"], ' +
            '[data-loc="detektiv"], [data-loc="detective"], ' +
            '[href*="detektiv.html"], [href*="detective.html"], ' +
            '#ploshadDetectiveBtn, #detektivBtn, #detectiveAgencyBtn, ' +
            '.detective-zone, .detektiv-zone, .detective-hotspot, .detektiv-hotspot'
        );
        if (match) return true;

        if (matchesDetectiveText(el)) return true;

        const childWithText = el.querySelector ? el.querySelector('[title*="Детектив" i], [aria-label*="Детектив" i], [alt*="Детектив" i]') : null;
        if (childWithText) return true;

        return false;
    }

    document.addEventListener('click', (e) => {
        if (!isPloshadScene()) return;
        const rawTarget = e.target;
        const target = rawTarget && rawTarget.closest
            ? rawTarget.closest('a, button, area, [role="button"], [data-action], [data-target], [data-loc], .hotspot, .scene-hotspot, .map-zone, img, div, span')
            : null;

        if (target && isDetectiveTarget(target)) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            openDetectiveAgency();
        }
    }, true);

    window.openPloshadDetectiveAgency = openDetectiveAgency;
})();
