(function () {
  const navToggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".nav");
  const header = document.querySelector(".header");
  const backToTop = document.querySelector(".back-to-top");
  const ano = document.getElementById("ano");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hasObserver = "IntersectionObserver" in window;

  if (ano) {
    ano.textContent = new Date().getFullYear();
  }

  /* Menu mobile */
  if (navToggle && nav) {
    navToggle.addEventListener("click", function () {
      const expanded = navToggle.getAttribute("aria-expanded") === "true";
      navToggle.setAttribute("aria-expanded", String(!expanded));
      nav.classList.toggle("is-open");
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        navToggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      });
    });
  }

  /* Header, seção atual no menu e botão de voltar ao topo */
  const spy = [];
  if (nav) {
    nav.querySelectorAll('a[href^="#"]').forEach(function (link) {
      const section = document.getElementById(link.hash.slice(1));
      if (section) {
        spy.push({ link: link, section: section });
      }
    });
  }

  function updateOnScroll() {
    const y = window.scrollY;

    if (header) {
      header.classList.toggle("is-scrolled", y > 20);
    }
    if (backToTop) {
      backToTop.classList.toggle("is-visible", y > window.innerHeight * 0.6);
    }

    if (header) {
      const range = document.documentElement.scrollHeight - window.innerHeight;
      header.style.setProperty("--progress", range > 0 ? Math.min(y / range, 1).toFixed(4) : 0);
    }

    let current = null;
    spy.forEach(function (item) {
      if (item.section.getBoundingClientRect().top <= window.innerHeight * 0.35) {
        current = item;
      }
    });
    if (y > 20 && spy.length && y + window.innerHeight >= document.documentElement.scrollHeight - 2) {
      current = spy[spy.length - 1];
    }
    spy.forEach(function (item) {
      if (item === current) {
        item.link.setAttribute("aria-current", "true");
      } else {
        item.link.removeAttribute("aria-current");
      }
    });
  }

  let ticking = false;
  function requestUpdate() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      updateOnScroll();
    });
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate, { passive: true });
  updateOnScroll();

  /* #topo é o header fixo: a âncora nativa não rola a página */
  document.querySelectorAll('a[href="#topo"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      window.scrollTo({ top: 0 });
      history.replaceState(null, "", window.location.pathname + window.location.search);
      const logo = document.querySelector(".header .logo");
      if (logo) {
        logo.focus({ preventScroll: true });
      }
    });
  });

  /* Seletor de serviços: monta a mensagem do orçamento */
  const picker = document.querySelector(".picker");
  const quote = document.querySelector("[data-quote]");
  if (picker && quote) {
    const boxes = Array.from(picker.querySelectorAll("input"));
    const status = picker.querySelector(".picker__status");
    const baseHref = quote.href;

    const updateQuote = function () {
      const chosen = boxes.filter(function (box) {
        return box.checked;
      }).map(function (box) {
        return box.value;
      });
      const url = new URL(baseHref);
      if (chosen.length) {
        const message = "Olá! Vim pelo site da Release Tecnologia e gostaria de fazer um orçamento para: " + chosen.join(", ") + ".";
        quote.href = url.origin + url.pathname + "?text=" + encodeURIComponent(message);
        status.textContent = chosen.length === 1
          ? "1 serviço incluído na sua mensagem."
          : chosen.length + " serviços incluídos na sua mensagem.";
      } else {
        quote.href = baseHref;
        status.textContent = "";
      }
    };

    picker.hidden = false;
    picker.addEventListener("change", updateQuote);
    document.querySelectorAll("[data-service]").forEach(function (link) {
      link.addEventListener("click", function () {
        boxes.forEach(function (box) {
          if (box.value === link.dataset.service) {
            box.checked = true;
          }
        });
        updateQuote();
      });
    });
    updateQuote();
  }

  /* Cards de serviço acompanham o mouse */
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".service").forEach(function (card) {
      card.addEventListener("pointermove", function (event) {
        const box = card.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        card.style.setProperty("--mx", x * 100 + "%");
        card.style.setProperty("--my", y * 100 + "%");
        if (!reducedMotion.matches) {
          card.style.setProperty("--rx", (0.5 - y) * 5 + "deg");
          card.style.setProperty("--ry", (x - 0.5) * 5 + "deg");
        }
      });
      card.addEventListener("pointerleave", function () {
        card.style.removeProperty("--rx");
        card.style.removeProperty("--ry");
      });
    });
  }

  /* Hero: palavras que se alternam e rede de pontos; pausa fora da tela */
  const hero = document.querySelector(".hero");
  const motionToggle = document.querySelector(".motion-toggle");
  if (hero && motionToggle && hasObserver) {
    const words = Array.from(hero.querySelectorAll(".rotator__word"));
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const pointer = { x: -999, y: -999 };
    let points = [];
    let width = 0;
    let height = 0;
    let visible = false;
    let paused = false;
    let frame = 0;
    let timer = 0;
    let wordIndex = 0;

    const resize = function () {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = hero.clientWidth;
      height = hero.clientHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const total = Math.min(70, Math.round(width * height / 16000));
      points = Array.from({ length: total }, function () {
        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.4,
          vy: (Math.random() - 0.5) * 0.4
        };
      });
    };

    const line = function (a, b, reach, strength) {
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (distance > reach) return;
      ctx.strokeStyle = "rgba(196, 22, 22, " + strength * (1 - distance / reach) + ")";
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    };

    const draw = function () {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "rgba(224, 24, 24, 0.45)";
      points.forEach(function (point, i) {
        point.x += point.vx;
        point.y += point.vy;
        if (point.x < 0 || point.x > width) point.vx *= -1;
        if (point.y < 0 || point.y > height) point.vy *= -1;
        ctx.beginPath();
        ctx.arc(point.x, point.y, 2, 0, Math.PI * 2);
        ctx.fill();
        for (let j = i + 1; j < points.length; j++) {
          line(point, points[j], 120, 0.22);
        }
        line(point, pointer, 180, 0.5);
      });
      frame = requestAnimationFrame(draw);
    };

    const nextWord = function () {
      words[wordIndex].classList.remove("is-active");
      wordIndex = (wordIndex + 1) % words.length;
      words[wordIndex].classList.add("is-active");
    };

    const sync = function () {
      cancelAnimationFrame(frame);
      clearInterval(timer);
      motionToggle.hidden = reducedMotion.matches;
      hero.classList.toggle("is-paused", paused);
      if (ctx) {
        canvas.hidden = reducedMotion.matches;
      }
      if (paused || reducedMotion.matches || !visible || document.hidden) return;
      if (ctx) {
        frame = requestAnimationFrame(draw);
      }
      if (words.length > 1) {
        timer = setInterval(nextWord, 2400);
      }
    };

    if (ctx) {
      canvas.className = "hero__canvas";
      hero.querySelector(".hero__bg").appendChild(canvas);
      resize();
      window.addEventListener("resize", function () {
        // no celular a barra de endereço muda só a altura: não recriar os pontos
        if (hero.clientWidth !== width) resize();
      });
      hero.addEventListener("pointermove", function (event) {
        const box = hero.getBoundingClientRect();
        pointer.x = event.clientX - box.left;
        pointer.y = event.clientY - box.top;
      });
      hero.addEventListener("pointerleave", function () {
        pointer.x = pointer.y = -999;
      });
    }

    motionToggle.addEventListener("click", function () {
      paused = !paused;
      motionToggle.setAttribute("aria-pressed", String(paused));
      sync();
    });
    document.addEventListener("visibilitychange", sync);
    reducedMotion.addEventListener("change", sync);
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      sync();
    }).observe(hero);
    sync();
  }

  /* Revelação ao rolar: só esconde o que ainda está abaixo da tela */
  if (hasObserver && !reducedMotion.matches) {
    const pending = new Set();

    const reveal = function (el) {
      pending.delete(el);
      observer.unobserve(el);
      el.classList.remove("reveal-wait");
      if (reducedMotion.matches) return;
      el.classList.add("reveal-in");
      el.addEventListener("animationend", function done(event) {
        if (event.target !== el) return;
        el.removeEventListener("animationend", done);
        el.classList.remove("reveal-in");
        el.style.removeProperty("--reveal-delay");
      });
    };

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          reveal(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px" });

    const targets = document.querySelectorAll(
      ".section__header, .about__text, .card, .service, .feature, .cta__content, .step"
    );
    const below = Array.from(targets).filter(function (el) {
      return el.getBoundingClientRect().top >= window.innerHeight;
    });
    below.forEach(function (el) {
      const index = Array.from(el.parentElement.children).indexOf(el);
      el.style.setProperty("--reveal-delay", (index % 4) * 80 + "ms");
      el.classList.add("reveal-wait");
      pending.add(el);
      observer.observe(el);
    });

    reducedMotion.addEventListener("change", function () {
      if (reducedMotion.matches) {
        Array.from(pending).forEach(reveal);
      }
    });
  }

  /* Contadores: partem dos números já escritos na página */
  if (hasObserver && !reducedMotion.matches) {
    const countUp = function (el) {
      const finalText = el.textContent;
      const parts = finalText.match(/^(\D*)(\d+)(\D*)$/);
      if (!parts) return;
      const total = Number(parts[2]);
      const duration = 1200;
      let start = null;

      requestAnimationFrame(function step(now) {
        if (start === null) start = now;
        const progress = Math.min((now - start) / duration, 1);
        if (progress === 1 || reducedMotion.matches) {
          el.textContent = finalText;
          return;
        }
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = parts[1] + Math.floor(total * eased) + parts[3];
        requestAnimationFrame(step);
      });
    };

    const counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          counterObserver.unobserve(entry.target);
          countUp(entry.target);
        }
      });
    });

    document.querySelectorAll("[data-counter]").forEach(function (el) {
      counterObserver.observe(el);
    });
  }
})();
