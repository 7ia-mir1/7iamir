/* === АВТОНОМНЫЙ МОДУЛЬ: ОТКРЫТИЕ ДЕТЕКТИВНОГО АГЕНТСТВА НА ПЛОЩАДИ (ploshad-detektiv.js) === */
(function () {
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

        window.location.href = 'detektiv.html';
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

        const text = (el.textContent || '').trim().toLowerCase();
        if (text.includes('детективн') || text.includes('сыскн')) {
            return true;
        }

        const aria = (el.getAttribute('aria-label') || el.getAttribute('title') || '').trim().toLowerCase();
        if (aria.includes('детективн') || aria.includes('сыскн')) {
            return true;
        }

        return false;
    }

    document.addEventListener('click', (e) => {
        if (!isPloshadScene()) return;
        const target = e.target && e.target.closest ? e.target.closest('a, button, area, [role="button"], [data-action], [data-target], [data-loc], .hotspot, .scene-hotspot, .map-zone, div') : null;
        if (!target) return;

        if (isDetectiveTarget(target)) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
            openDetectiveAgency();
        }
    }, true);

    window.openPloshadDetectiveAgency = openDetectiveAgency;
})();
