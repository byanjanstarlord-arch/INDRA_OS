// INDRA OS — Landing Page GSAP Scroll Animation Controller
// Handles: navbar morph, hero entrance, stats count-up, bento reveals,
//          showcase pinned scroll, CTA reveal, text scrub

(function () {
    'use strict';

    // Wait for GSAP + ScrollTrigger to be available
    function waitForGSAP(callback) {
        if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
            gsap.registerPlugin(ScrollTrigger);
            callback();
        } else {
            setTimeout(function() { waitForGSAP(callback); }, 100);
        }
    }

    function initAnimations() {
        // =============================================
        // 1. NAVBAR SCROLL MORPH
        // =============================================
        const nav = document.querySelector('.landing-nav');
        if (nav) {
            ScrollTrigger.create({
                trigger: '.hero-section',
                start: 'top top',
                end: 'bottom top',
                onUpdate: function(self) {
                    if (self.progress > 0.05) {
                        nav.classList.add('scrolled');
                    } else {
                        nav.classList.remove('scrolled');
                    }
                }
            });
        }

        // =============================================
        // 2. HERO STAGGERED ENTRANCE
        // =============================================
        const heroTl = gsap.timeline({
            defaults: { ease: 'power3.out', duration: 0.9 }
        });

        heroTl
            .to('.hero-badge', {
                opacity: 1,
                y: 0,
                duration: 0.7,
                delay: 0.3
            })
            .to('.hero-headline', {
                opacity: 1,
                y: 0,
                duration: 1
            }, '-=0.4')
            .to('.hero-subtext', {
                opacity: 1,
                y: 0,
                duration: 0.8
            }, '-=0.6')
            .to('.hero-ctas', {
                opacity: 1,
                y: 0,
                duration: 0.8
            }, '-=0.5')
            .to('.floating-widget', {
                opacity: 1,
                stagger: 0.15,
                duration: 0.8,
                ease: 'power2.out'
            }, '-=0.4');

        // =============================================
        // 3. MARQUEE FADE IN
        // =============================================
        gsap.from('.marquee-section', {
            scrollTrigger: {
                trigger: '.marquee-section',
                start: 'top 92%',
                once: true
            },
            opacity: 0,
            y: 30,
            duration: 0.8,
            ease: 'power2.out'
        });

        // =============================================
        // 4. STATS COUNTER ANIMATION
        // =============================================
        var statsAnimated = false;

        ScrollTrigger.create({
            trigger: '.stats-section',
            start: 'top 80%',
            onEnter: function() {
                if (statsAnimated) return;
                statsAnimated = true;
                animateCounters();
            }
        });

        function animateCounters() {
            var counters = document.querySelectorAll('.stat-number[data-target]');
            counters.forEach(function(el) {
                var target = el.getAttribute('data-target');
                var suffix = el.getAttribute('data-suffix') || '';
                var prefix = el.getAttribute('data-prefix') || '';

                // Detect if target is a plain number
                var numericTarget = parseFloat(target);

                if (!isNaN(numericTarget)) {
                    var obj = { val: 0 };
                    gsap.to(obj, {
                        val: numericTarget,
                        duration: 2,
                        ease: 'power2.out',
                        onUpdate: function() {
                            if (numericTarget % 1 !== 0) {
                                el.textContent = prefix + obj.val.toFixed(1) + suffix;
                            } else {
                                el.textContent = prefix + Math.floor(obj.val).toLocaleString() + suffix;
                            }
                        }
                    });
                } else {
                    // Non-numeric like "24/7" — just fade in
                    gsap.from(el, {
                        opacity: 0,
                        y: 20,
                        duration: 0.6,
                        ease: 'power2.out'
                    });
                }
            });
        }

        // Stats wrapper entrance
        gsap.from('.stats-wrapper', {
            scrollTrigger: {
                trigger: '.stats-section',
                start: 'top 88%',
                once: true
            },
            opacity: 0,
            y: 40,
            scale: 0.97,
            duration: 0.9,
            ease: 'power3.out'
        });

        // =============================================
        // 5. FEATURES SECTION HEADER
        // =============================================
        gsap.from('.features-header', {
            scrollTrigger: {
                trigger: '.features-section',
                start: 'top 88%',
                once: true
            },
            opacity: 0,
            y: 40,
            duration: 0.8,
            ease: 'power3.out'
        });

        // =============================================
        // 6. STICKY FEATURES CARD STACK ANIMATION
        // =============================================
        const featuresContainer = document.getElementById('features-scroll-container');
        const featuresCards = document.querySelectorAll('.features-card-motion');
        const totalFeaturesCards = featuresCards.length;

        function mapRange(value, inMin, inMax, outMin, outMax) {
            if (value <= inMin) return outMin;
            if (value >= inMax) return outMax;
            return outMin + ((value - inMin) * (outMax - outMin)) / (inMax - inMin);
        }

        function handleFeaturesCardStack() {
            if (!featuresContainer || featuresCards.length === 0) return;

            const rect = featuresContainer.getBoundingClientRect();
            const scrollTop = window.scrollY || document.documentElement.scrollTop;
            const elementTop = rect.top + scrollTop;

            const totalScrollableHeight = rect.height - window.innerHeight;
            if (totalScrollableHeight <= 0) return;

            let scrollYProgress = (scrollTop - elementTop) / totalScrollableHeight;
            scrollYProgress = Math.max(0, Math.min(1, scrollYProgress));

            featuresCards.forEach((card, i) => {
                // Calculate scale programmatically: e.g. target scale 0.8 to 1.0 depending on index
                const targetScale = Math.max(0.7, 1 - (totalFeaturesCards - i - 1) * 0.05);

                const rangeStart = i * 0.25;
                const rangeEnd = 1;
                const currentScale = mapRange(scrollYProgress, rangeStart, rangeEnd, 1, targetScale);

                // Map dynamic top matching calculation: top: calc(-2vh + ${i * 25 + 160}px)
                const dynamicTop = `calc(-2vh + ${i * 25 + 160}px)`;

                card.style.top = dynamicTop;
                card.style.transform = `scale(${currentScale})`;
            });
        }

        // Bind scroll animations to Lenis, standard scroll, and resize
        if (typeof lenis !== 'undefined') {
            lenis.on('scroll', handleFeaturesCardStack);
        }
        window.addEventListener('scroll', handleFeaturesCardStack);
        window.addEventListener('resize', handleFeaturesCardStack);

        // Run immediately
        handleFeaturesCardStack();


        // =============================================
        // 7. SHOWCASE SECTION
        // =============================================
        var showcaseCards = gsap.utils.toArray('.showcase-card');

        if (showcaseCards.length > 0) {
            // Set initial hidden state explicitly
            gsap.set(showcaseCards, { opacity: 0, x: 40 });

            ScrollTrigger.create({
                trigger: '.showcase-cards',
                start: 'top 88%',
                once: true,
                onEnter: function() {
                    gsap.to(showcaseCards, {
                        opacity: 1,
                        x: 0,
                        stagger: 0.12,
                        duration: 0.7,
                        ease: 'power3.out'
                    });
                }
            });
        }

        // Showcase dot indicators (highlight as cards scroll by)
        var showcaseDots = document.querySelectorAll('.showcase-dot');

        showcaseCards.forEach(function(card, index) {
            ScrollTrigger.create({
                trigger: card,
                start: 'top center',
                end: 'bottom center',
                onEnter: function() {
                    setActiveDot(index);
                },
                onEnterBack: function() {
                    setActiveDot(index);
                }
            });
        });

        function setActiveDot(activeIndex) {
            showcaseDots.forEach(function(dot, i) {
                if (i === activeIndex) {
                    dot.classList.add('active');
                } else {
                    dot.classList.remove('active');
                }
            });
        }

        // =============================================
        // 8. CTA SECTION REVEAL
        // =============================================
        gsap.from('.cta-content', {
            scrollTrigger: {
                trigger: '.cta-section',
                start: 'top 88%',
                once: true
            },
            opacity: 0,
            y: 50,
            scale: 0.96,
            duration: 1,
            ease: 'power3.out'
        });

        // Animate glow orbs
        gsap.to('.cta-glow-orb.orb-1', {
            x: 30,
            y: 20,
            duration: 8,
            ease: 'none',
            repeat: -1,
            yoyo: true
        });

        gsap.to('.cta-glow-orb.orb-2', {
            x: -25,
            y: -15,
            duration: 10,
            ease: 'none',
            repeat: -1,
            yoyo: true
        });

        // =============================================
        // 9. MAGNETIC BUTTON EFFECT ON CTA
        // =============================================
        var magneticBtn = document.querySelector('.btn-cta-main');
        if (magneticBtn) {
            magneticBtn.addEventListener('mousemove', function(e) {
                var rect = magneticBtn.getBoundingClientRect();
                var x = e.clientX - rect.left - rect.width / 2;
                var y = e.clientY - rect.top - rect.height / 2;

                gsap.to(magneticBtn, {
                    x: x * 0.2,
                    y: y * 0.2,
                    duration: 0.3,
                    ease: 'power2.out'
                });
            });

            magneticBtn.addEventListener('mouseleave', function() {
                gsap.to(magneticBtn, {
                    x: 0,
                    y: 0,
                    duration: 0.5,
                    ease: 'elastic.out(1, 0.4)'
                });
            });
        }

        // =============================================
        // 10. REFRESH SCROLLTRIGGER ON LOAD
        // =============================================
        window.addEventListener('load', function() {
            ScrollTrigger.refresh();
        });
    }

    // Boot everything
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            waitForGSAP(initAnimations);
        });
    } else {
        waitForGSAP(initAnimations);
    }
})();
