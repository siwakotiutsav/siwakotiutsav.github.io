/* ==========================================================================
   Shared Site Interactions for Utsav Siwakoti (v2.7)
   - Light / Dark mode toggle (localStorage persisted, zero-flash with <head>)
   - 10-Palette Color Switcher (Classic, Imperial, Prism, Nebula, Forest,
     Ember, Arctic, Amber, Aurora, Sakura)
   - Active navigation highlighting & submenu auto-open
   - Accessible image lightbox (Outreach, KU Outreach, Astrophotography, Figures)
   - Subtle, privacy-friendly static visitor counter (Busuanzi, fails gracefully)
   ========================================================================== */

(function () {
	'use strict';

	var root = document.documentElement;
	var body = document.body;

	/* 0. Ensure is-preload is always cleared promptly (prevents hidden sidebar on slow loads) */
	if (body.classList.contains('is-preload')) {
		window.setTimeout(function () {
			body.classList.remove('is-preload');
		}, 120);
	}

	/* 1. Theme Toggle (Light vs. Dark background brightness only) */
	var storedTheme = null;
	try {
		storedTheme = localStorage.getItem('site-theme');
	} catch (e) {
		storedTheme = null;
	}

	if (storedTheme === 'dark' || root.classList.contains('dark-mode')) {
		root.classList.add('dark-mode');
		body.classList.add('dark-mode');
	}

	function updateThemeButton(btn) {
		if (!btn) return;
		var isDark = body.classList.contains('dark-mode');
		btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
		btn.innerHTML = isDark
			? '<i class="fas fa-sun" aria-hidden="true"></i><span>Lights On</span>'
			: '<i class="fas fa-moon" aria-hidden="true"></i><span>Lights Off</span>';
	}

	var toggleBtn = document.getElementById('toggle-theme');
	if (toggleBtn) {
		updateThemeButton(toggleBtn);
		toggleBtn.addEventListener('click', function () {
			var isDark = body.classList.toggle('dark-mode');
			root.classList.toggle('dark-mode', isDark);
			try {
				localStorage.setItem('site-theme', isDark ? 'dark' : 'light');
			} catch (e) {
				/* ignore storage restrictions */
			}
			updateThemeButton(toggleBtn);
		});
	}

	/* 2. Color Palette Switcher (Independent of Light/Dark mode) */
	var PALETTES = [
		{ id: 'default', label: 'Classic' },
		{ id: 'imperial', label: 'Imperial' },
		{ id: 'prism', label: 'Prism' },
		{ id: 'nebula', label: 'Nebula' },
		{ id: 'emerald', label: 'Forest' },
		{ id: 'crimson-gold', label: 'Ember' },
		{ id: 'nordic', label: 'Arctic' },
		{ id: 'solar', label: 'Amber' },
		{ id: 'aurora', label: 'Aurora' },
		{ id: 'rosewood', label: 'Sakura' }
	];

	function findPaletteIndex(id) {
		for (var i = 0; i < PALETTES.length; i++) {
			if (PALETTES[i].id === id) return i;
		}
		return 0;
	}

	var storedPalette = null;
	try {
		storedPalette = localStorage.getItem('site-palette');
	} catch (e) {
		storedPalette = null;
	}

	var currentPaletteIndex = findPaletteIndex(
		storedPalette || root.getAttribute('data-palette') || 'default'
	);

	function applyPalette(index, persist) {
		var entry = PALETTES[index] || PALETTES[0];
		if (entry.id === 'default') {
			root.removeAttribute('data-palette');
		} else {
			root.setAttribute('data-palette', entry.id);
		}

		if (persist) {
			try {
				localStorage.setItem('site-palette', entry.id);
			} catch (e) {
				/* ignore storage restrictions */
			}
		}

		var paletteBtn = document.getElementById('toggle-palette');
		if (paletteBtn) {
			var nextEntry = PALETTES[(index + 1) % PALETTES.length];
			var tooltip = 'Palette: ' + entry.label + ' (click for ' + nextEntry.label + ')';
			paletteBtn.setAttribute('title', tooltip);
			paletteBtn.setAttribute('aria-label', 'Palette: ' + entry.label);
			var labelEl = paletteBtn.querySelector('.palette-label');
			if (labelEl) {
				labelEl.textContent = entry.label;
			}
		}
	}

	applyPalette(currentPaletteIndex, false);

	var paletteBtn = document.getElementById('toggle-palette');
	if (paletteBtn) {
		paletteBtn.addEventListener('click', function () {
			currentPaletteIndex = (currentPaletteIndex + 1) % PALETTES.length;
			applyPalette(currentPaletteIndex, true);
		});
	}

	/* 3. Active Navigation Highlighting & Submenu Expansion */
	var currentPath = window.location.pathname.replace(/\/$/, '/index.html');
	var menu = document.getElementById('menu');
	if (menu) {
		var links = menu.querySelectorAll('a[href]');
		links.forEach(function (link) {
			var href = link.getAttribute('href');
			if (!href || href.indexOf('http') === 0 || href.indexOf('#') !== -1) return;

			var resolved = new URL(href, window.location.href).pathname;
			if (resolved === currentPath) {
				link.classList.add('active-link');
				link.setAttribute('aria-current', 'page');

				var parentSubmenu = link.closest('ul');
				if (parentSubmenu && parentSubmenu.parentElement) {
					var opener = parentSubmenu.parentElement.querySelector(':scope > .opener');
					if (opener) {
						opener.classList.add('active');
					}
				}
			}
		});
	}

	/* 4. Accessible Image Lightbox */
	var triggers = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));
	if (triggers.length > 0) {
		var overlay = document.createElement('div');
		overlay.id = 'site-lightbox';
		overlay.setAttribute('role', 'dialog');
		overlay.setAttribute('aria-modal', 'true');
		overlay.setAttribute('aria-label', 'Image preview');
		overlay.innerHTML =
			'<button type="button" class="lightbox-btn lightbox-close" aria-label="Close image preview">&times;</button>' +
			'<button type="button" class="lightbox-btn lightbox-prev" aria-label="Previous image">&#8249;</button>' +
			'<div class="lightbox-stage"><img src="" alt=""></div>' +
			'<p class="lightbox-caption"></p>' +
			'<button type="button" class="lightbox-btn lightbox-next" aria-label="Next image">&#8250;</button>';
		document.body.appendChild(overlay);

		var lbImg = overlay.querySelector('img');
		var lbCaption = overlay.querySelector('.lightbox-caption');
		var btnClose = overlay.querySelector('.lightbox-close');
		var btnPrev = overlay.querySelector('.lightbox-prev');
		var btnNext = overlay.querySelector('.lightbox-next');

		var currentGroup = [];
		var currentIndex = 0;
		var lastFocused = null;

		function showImage(index) {
			if (!currentGroup.length) return;
			currentIndex = (index + currentGroup.length) % currentGroup.length;
			var item = currentGroup[currentIndex];
			var imgChild = item.querySelector('img');
			lbImg.src = item.getAttribute('href');
			lbImg.alt = item.getAttribute('data-caption') || (imgChild ? imgChild.alt : '');
			lbCaption.textContent = item.getAttribute('data-caption') || (imgChild ? imgChild.alt : '');

			var showNav = currentGroup.length > 1;
			btnPrev.style.display = showNav ? 'block' : 'none';
			btnNext.style.display = showNav ? 'block' : 'none';
		}

		function openLightbox(trigger) {
			var groupName = trigger.getAttribute('data-lightbox');
			currentGroup = triggers.filter(function (el) {
				return el.getAttribute('data-lightbox') === groupName;
			});
			currentIndex = currentGroup.indexOf(trigger);
			lastFocused = document.activeElement;
			showImage(currentIndex);
			overlay.classList.add('is-open');
			document.body.style.overflow = 'hidden';
			btnClose.focus();
		}

		function closeLightbox() {
			overlay.classList.remove('is-open');
			document.body.style.overflow = '';
			if (lastFocused && typeof lastFocused.focus === 'function') {
				lastFocused.focus();
			}
		}

		triggers.forEach(function (trigger) {
			trigger.addEventListener('click', function (e) {
				e.preventDefault();
				openLightbox(trigger);
			});
		});

		btnClose.addEventListener('click', closeLightbox);
		btnPrev.addEventListener('click', function (e) {
			e.stopPropagation();
			showImage(currentIndex - 1);
		});
		btnNext.addEventListener('click', function (e) {
			e.stopPropagation();
			showImage(currentIndex + 1);
		});
		overlay.addEventListener('click', function (e) {
			if (e.target === overlay) {
				closeLightbox();
			}
		});
		document.addEventListener('keydown', function (e) {
			if (!overlay.classList.contains('is-open')) return;
			if (e.key === 'Escape') closeLightbox();
			if (e.key === 'ArrowLeft') showImage(currentIndex - 1);
			if (e.key === 'ArrowRight') showImage(currentIndex + 1);
		});
	}

	/* 5. Subtle Privacy-Friendly Visitor Counter (Busuanzi; fails gracefully if blocked) */
	var counterContainer = document.getElementById('busuanzi_container_site_pv');
	if (counterContainer && window.location.protocol.indexOf('http') === 0) {
		var counterScript = document.createElement('script');
		counterScript.src = 'https://busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js';
		counterScript.async = true;
		counterScript.referrerPolicy = 'no-referrer-when-downgrade';
		counterScript.onerror = function () {
			counterContainer.style.display = 'none';
		};
		document.body.appendChild(counterScript);
	}
})();
