/* ==========================================================================
   Shared Site Interactions for Utsav Siwakoti
   - Dark / Light mode toggle (localStorage persisted)
   - Active navigation highlighting & submenu auto-open
   - Accessible image lightbox (Outreach, Astrophotography, Research figures)
   ========================================================================== */

(function () {
	'use strict';

	/* 0. Ensure is-preload is always cleared promptly (prevents hidden sidebar on slow loads) */
	if (document.body.classList.contains('is-preload')) {
		window.setTimeout(function () {
			document.body.classList.remove('is-preload');
		}, 120);
	}

	/* 1. Theme Toggle (Default: Editorial Light; Toggleable to Dark Mode) */
	var body = document.body;
	var storedTheme = null;
	try {
		storedTheme = localStorage.getItem('site-theme');
	} catch (e) {
		storedTheme = null;
	}

	if (storedTheme === 'dark') {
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
			try {
				localStorage.setItem('site-theme', isDark ? 'dark' : 'light');
			} catch (e) {
				/* ignore storage restrictions */
			}
			updateThemeButton(toggleBtn);
		});
	}

	/* 2. Active Navigation Highlighting & Submenu Expansion */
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

	/* 3. Accessible Image Lightbox */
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
})();
