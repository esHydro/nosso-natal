document.addEventListener('DOMContentLoaded', () => {
    const $ = id => document.getElementById(id);
    const open = id => $(id).showModal();

    // Neve delicada em camadas, sem bloquear os cliques.
    const snowCount = window.innerWidth < 600 ? 44 : 72;
    for (let i = 0; i < snowCount; i++) {
        const f = document.createElement('span');
        const crystal = i % 8 === 0;
        const size = crystal ? 8 + Math.random() * 5 : 1.5 + Math.random() * 3.8;
        const duration = 13 + Math.random() * 15;
        f.className = crystal ? 'flake crystal' : 'flake powder';
        f.textContent = crystal ? '❄' : '';
        f.style.cssText = `left:${Math.random()*100}%;--flake-size:${size}px;--flake-opacity:${.22+Math.random()*.48};--drift:${(Math.random()-.5)*90}px;animation-duration:${duration}s;animation-delay:${-Math.random()*duration}s`;
        $('snow').append(f);
    }
    const lights = [[50,15],[47,23],[54,29],[43,33],[58,40],[37,44],[50,48],[63,51],[31,58],[45,61],[55,68],[68,65],[35,72],[58,75],[25,77],[72,79]];
    lights.forEach(([x,y], i) => {
        const light = document.createElement('span');
        light.className = 'twinkle';
        light.style.cssText = `left:${x}%;top:${y}%;animation-delay:${-i*.37}s`;
        $('twinkles').append(light);
    });

    // A animação começa somente depois que a introdução terminou.
    const ornaments = Array.from(document.querySelectorAll('.orn'));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const scene = document.querySelector('.scene');
    const tree = scene.querySelector('img');
    const main = $('main');
    const intro = $('intro');
    const skip = $('skipReveal');
    const activeAnimations = [];
    let started = false;
    let skipped = false;

    function animateElement(element, frames, options) {
        const animation = element.animate(frames, {fill:'both', ...options});
        activeAnimations.push(animation);
        return animation.finished.catch(() => {});
    }
    function finishEntrance() {
        main.classList.remove('staging');
        main.inert = false;
        intro.hidden = true;
        main.hidden = false;
        skip.hidden = true;
        document.body.classList.remove('reveal-lock');
        activeAnimations.splice(0).forEach(animation => animation.cancel());
        $('treeHeading').focus({preventScroll:true});
    }
    skip.onclick = () => {
        skipped = true;
        finishEntrance();
    };

    function fitTree() {
        if (main.hidden) return;
        scene.style.maxWidth = '';
        const available = window.innerHeight - scene.getBoundingClientRect().top - 12;
        // Mantém os galhos e os presentes dentro da tela durante a queda.
        scene.style.maxWidth = Math.max(220, available * 0.8) + 'px';
    }

    $('start').onclick = async () => {
        if (started) return;
        started = true;
        $('start').disabled = true;
        try {
            if (tree.decode) await tree.decode().catch(() => {});
            // Primeiro desaparece a página de entrada.
            await animateElement(intro, [
                {opacity:1, transform:'scale(1)'},
                {opacity:0, transform:'scale(1.025)'}
            ], {duration:850, easing:'ease-in-out'});

            intro.hidden = true;
            main.classList.add('staging');
            main.inert = true;
            main.hidden = false;
            document.body.classList.add('reveal-lock');
            skip.hidden = false;
            window.scrollTo(0,0);
            fitTree();
            // Aguarda o layout ser pintado antes de iniciar a revelação.
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            if (skipped) return;

            // A árvore sobe devagar e aparece por completo, sem nenhuma bola.
            animateElement($('treeHeading'), [
                {opacity:0, transform:'translateY(12px)'},
                {opacity:1, transform:'translateY(0)'}
            ], {duration:750,easing:'ease-out'});
            animateElement(scene.querySelector('.tree-aura'), [
                {opacity:0}, {opacity:1}
            ], {duration:1400});
            await animateElement(tree, [
                {opacity:0,transform:'translateY(65px) scale(.77)',filter:'brightness(.6)'},
                {opacity:1,transform:'translateY(-3px) scale(1.015)',filter:'brightness(1.08)',offset:.82},
                {opacity:1,transform:'translateY(0) scale(1)',filter:'brightness(1)'}
            ], {duration:1650,easing:'cubic-bezier(.2,.72,.25,1)'});
            if (skipped) return;

            animateElement($('twinkles'), [{opacity:0},{opacity:1}], {duration:700});

            // Cada bola percorre o espaço real da tela, do alto ao seu galho.
            const falls = ornaments.map((ball, i) => {
                const destination = ball.getBoundingClientRect();
                const travel = Math.max(120, destination.top + destination.height + 35);
                const sway = i % 2 === 0 ? -28 : 28;
                return animateElement(ball, [
                    {opacity:0,transform:`translate(calc(-50% + ${sway}px),calc(-50% - ${travel}px)) rotate(-25deg) scale(.86)`,offset:0,easing:'cubic-bezier(.5,0,.92,.64)'},
                    {opacity:1,transform:`translate(-50%,calc(-50% - ${travel*.82}px)) rotate(-16deg) scale(.9)`,offset:.16},
                    {opacity:1,transform:'translate(-50%,-40%) rotate(8deg) scale(1.05)',offset:.72,easing:'ease-out'},
                    {opacity:1,transform:'translate(-50%,-85%) rotate(-5deg)',offset:.85,easing:'ease-in-out'},
                    {opacity:1,transform:'translate(-50%,-50%) rotate(0deg) scale(1)',offset:1}
                ], {duration:1150,delay:i*300});
            });
            await Promise.all(falls);
            if (skipped) return;

            // Com as bolas encaixadas, surgem os presentes e a cartinha.
            await Promise.all([
                animateElement(scene.querySelector('.gifts'), [
                    {opacity:0,transform:'translateY(16px)'},{opacity:1,transform:'translateY(0)'}
                ], {duration:550,easing:'ease-out'}),
                ...Array.from(main.querySelectorAll('.letter, footer')).map(el =>
                    animateElement(el,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'translateY(0)'}],{duration:550}))
            ]);
            if (!skipped) finishEntrance();
        } catch (error) {
            console.error('Não foi possível executar a animação de entrada:', error);
            finishEntrance();
        }
    };
    window.addEventListener('resize', () => { if (started && !main.inert) fitTree(); });

    document.querySelectorAll('[data-close]').forEach(b => {
        b.onclick = () => b.closest('dialog').close();
    });
    let count = 0;
    let giftOpening = false;
    const secretStar = $('secretStar');
    const glowPositions = [[50,13],[43,23],[58,26],[39,32],[54,35],[65,38],[31,44],[47,45],[69,49],[35,53],[57,54],[73,57],[28,60],[43,61],[62,65],[75,68],[24,73],[38,73],[56,74],[77,77],[18,82],[37,82],[62,83],[82,83]];
    let pendingSparkles = 0;
    function illuminateTree() {
        const fraction = count / 8;
        main.style.setProperty('--tree-brightness', (1 + fraction * .12).toFixed(3));
        main.style.setProperty('--tree-glow', (.22 + fraction * .78).toFixed(3));
        for (let i = (count - 1) * 3; i < count * 3; i++) {
            const [x, y] = glowPositions[i];
            const light = document.createElement('span');
            light.className = 'discovered-light';
            light.style.setProperty('--light-x', x + '%');
            light.style.setProperty('--light-y', y + '%');
            light.style.setProperty('--light-delay', (-i * .37) + 's');
            $('discoveryLights').append(light);
        }
        pendingSparkles++;
        if (count === 8) {
            main.classList.add('all-discovered');
            secretStar.hidden = false;
            $('treeHint').textContent = 'A estrela guarda uma última surpresa. Toque nela!';
        }
    }
    function releaseTreeSparks() {
        if (!pendingSparkles) return;
        pendingSparkles = 0;
        const field = $('discoverySparks');
        field.replaceChildren();
        if (reduceMotion.matches) return;
        for (let i = 0; i < 14; i++) {
            const spark = document.createElement('span');
            spark.textContent = i % 4 === 0 ? '✦' : '·';
            spark.style.setProperty('--spark-x', (26 + Math.random()*48) + '%');
            spark.style.setProperty('--spark-y', (45 + Math.random()*41) + '%');
            spark.style.setProperty('--spark-drift', ((Math.random()-.5)*55) + 'px');
            spark.style.setProperty('--spark-delay', (i*.08) + 's');
            field.append(spark);
        }
    }
    $('note').addEventListener('close', releaseTreeSparks);
    $('ticketModal').addEventListener('close', releaseTreeSparks);
    secretStar.onclick = () => {
        if (count !== 8 || giftOpening) return;
        secretStar.classList.add('star-visited');
        open('starModal');
    };
    function openGift(button) {
        // Um presente já descoberto fica aberto; o vale pode ser relido.
        if (button.classList.contains('opened')) {
            $('ticketText').textContent = button.dataset.note;
            open('ticketModal');
            return;
        }
        giftOpening = true;
        const burst = button.querySelector('.gift-burst');
        burst.replaceChildren();
        if (!reduceMotion.matches) {
            for (let i = 0; i < 16; i++) {
                const particle = document.createElement('span');
                particle.className = i % 3 === 0 ? 'burst-star' : 'burst-bauble';
                if (i % 3 === 0) particle.textContent = i % 2 === 0 ? '✦' : '♥';
                const angle = (210 + i * 12) * Math.PI / 180;
                const radius = 70 + (i % 5) * 19;
                particle.style.setProperty('--burst-x', Math.cos(angle) * radius + 'px');
                particle.style.setProperty('--burst-y', Math.sin(angle) * radius - 25 + 'px');
                particle.style.setProperty('--burst-color', ['#e9c27d','#a92d41','#fff2c6'][i % 3]);
                particle.style.setProperty('--burst-delay', 0.16 + (i % 4) * 0.055 + 's');
                burst.append(particle);
            }
        }
        button.classList.add('opening');
        const revealTicket = () => {
            $('ticketText').textContent = button.dataset.note;
            button.classList.add('opened');
            button.classList.remove('opening');
            button.setAttribute('aria-label', 'Rever vale: ' + button.dataset.ticket);
            open('ticketModal');
            burst.replaceChildren();
            giftOpening = false;
        };
        if (reduceMotion.matches) revealTicket();
        else setTimeout(revealTicket, 1050);
    }
    document.querySelectorAll('[data-note]').forEach(b => {
        b.onclick = () => {
            if (giftOpening) return;
            if (!b.classList.contains('seen')) {
                b.classList.add('seen');
                $('count').textContent = `${++count} de 8 surpresas descobertas`;
                $('progress').value = count;
                illuminateTree();
            }
            if (b.dataset.ticket) { openGift(b); return; }
            const hasPhoto = Boolean(b.dataset.photo);
            $('note').classList.toggle('with-photo', hasPhoto);
            $('noteTitle').textContent = hasPhoto ? b.dataset.title : 'Um presente para você';
            $('notePhoto').hidden = !hasPhoto;
            $('noteText').hidden = hasPhoto;
            if (hasPhoto) {
                $('memoryImage').src = b.dataset.photo;
                $('memoryImage').alt = b.dataset.title;
                $('photoCaption').textContent = b.dataset.note;
            } else {
                $('memoryImage').removeAttribute('src');
                $('noteText').textContent = b.dataset.note;
            }
            open('note');
        };
    });
    // A carta tem uma abertura própria, com lacre, envelope e papel.
    const letterDialog = $('paper');
    const letterOpening = $('letterOpening');
    const letterReading = $('letterReading');
    const letterScroll = $('letterScroll');
    const letterProgress = $('letterProgress');
    const letterSparks = $('letterSparks');
    let letterTimer = null;
    let letterObserver = null;

    function updateLetterProgress() {
        const total = letterScroll.scrollHeight - letterScroll.clientHeight;
        const percent = total > 0 ? Math.min(100, Math.max(0, letterScroll.scrollTop / total * 100)) : 100;
        letterProgress.firstElementChild.style.width = percent + '%';
        letterProgress.setAttribute('aria-valuenow', Math.round(percent));
    }

    function revealLetter() {
        if (!letterDialog.open) return;
        letterOpening.hidden = true;
        letterReading.hidden = false;
        letterDialog.classList.remove('unsealing');
        letterDialog.classList.add('reading');
        letterScroll.scrollTop = 0;
        updateLetterProgress();
        if (typeof IntersectionObserver === 'function' && !reduceMotion.matches) {
            letterObserver = new IntersectionObserver((entries, observer) => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    entry.target.animate([
                        {opacity:.35, transform:'translateY(11px)'},
                        {opacity:1, transform:'translateY(0)'}
                    ], {duration:650, easing:'ease-out'});
                    observer.unobserve(entry.target);
                });
            }, {root:letterScroll, threshold:.15});
            letterReading.querySelectorAll('.letter-paragraph, .letter-finale').forEach(element => letterObserver.observe(element));
        }
        letterScroll.focus({preventScroll:true});
    }

    $('letter').onclick = () => {
        if (giftOpening || letterDialog.open) return;
        clearTimeout(letterTimer);
        if (letterObserver) letterObserver.disconnect();
        letterDialog.classList.remove('reading', 'unsealing');
        letterOpening.hidden = false;
        letterReading.hidden = true;
        letterSparks.replaceChildren();
        for (let i = 0; i < 14; i++) {
            const spark = document.createElement('span');
            spark.textContent = i % 3 === 0 ? '♥' : '✦';
            spark.style.setProperty('--spark-x', (Math.cos(i * Math.PI * 2 / 14) * (75 + i % 4 * 26)) + 'px');
            spark.style.setProperty('--spark-y', (Math.sin(i * Math.PI * 2 / 14) * 90 - 45) + 'px');
            spark.style.setProperty('--spark-delay', (0.68 + i % 4 * 0.055) + 's');
            letterSparks.append(spark);
        }
        open('paper');
        // Força um novo quadro para reiniciar a animação ao abrir novamente.
        void letterOpening.offsetWidth;
        letterDialog.classList.add('unsealing');
        letterTimer = setTimeout(revealLetter, 2200);
    };

    letterScroll.addEventListener('scroll', updateLetterProgress, {passive:true});
    letterDialog.addEventListener('close', () => {
        clearTimeout(letterTimer);
        if (letterObserver) { letterObserver.disconnect(); letterObserver = null; }
        letterDialog.classList.remove('unsealing', 'reading');
        letterSparks.replaceChildren();
    });
    // Revelação do pedido e celebração — sem alterar as outras etapas.
    const ask = $('ask'), done = $('done'), no = $('no'), arena = $('arena');
    let position = 0;

    function makeProposalParticles() {
        const field = $('proposalParticles');
        field.replaceChildren();
        for (let i = 0; i < 18; i++) {
            const particle = document.createElement('span');
            particle.textContent = i % 3 === 0 ? '♥' : '✦';
            particle.style.setProperty('--particle-x', (6 + Math.random()*88) + '%');
            particle.style.setProperty('--particle-y', (5 + Math.random()*88) + '%');
            particle.style.setProperty('--particle-size', (8 + Math.random()*12) + 'px');
            particle.style.setProperty('--particle-delay', (-Math.random()*7) + 's');
            particle.style.setProperty('--particle-duration', (5 + Math.random()*5) + 's');
            field.append(particle);
        }
    }
    function showProposal() {
        position = 0;
        no.style.position = '';
        no.style.left = '';
        no.style.top = '';
        makeProposalParticles();
        ask.classList.remove('proposal-enter');
        open('ask');
        void ask.offsetWidth;
        ask.classList.add('proposal-enter');
    }
    $('question').onclick = () => {
        if (letterReading.hidden) return;
        letterDialog.close();
        showProposal();
    };

    function flee() {
        const w = Math.max(0, arena.clientWidth - no.offsetWidth);
        const h = Math.max(0, arena.clientHeight - no.offsetHeight);
        const spots = [[0,h],[w,h],[w,65],[0,65]];
        position = (position + 1) % spots.length;
        const [x,y] = spots[position];
        no.style.position = 'absolute';
        no.style.left = x + 'px';
        no.style.top = Math.min(h,y) + 'px';
    }
    no.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') flee(); });
    no.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') { e.preventDefault(); flee(); } });
    no.onclick = e => { e.preventDefault(); flee(); };

    // O instante do primeiro SIM fica neste navegador, sem enviar dados.
    const relationshipKey = 'natal-para-nos-inicio-namoro-v14';
    // A data guardada não equivale a aceitar o pedido nesta visita.
    let acceptedThisVisit = false;
    let relationshipStart = 0;
    let clockInterval = null;
    try {
        const saved = Number(localStorage.getItem(relationshipKey));
        if (Number.isFinite(saved) && saved > 0 && saved <= Date.now()) relationshipStart = saved;
    } catch (_) {}
    $('revisitCelebration').hidden = true;
    function updateRelationshipClock() {
        const seconds = Math.max(0, Math.floor((Date.now() - relationshipStart) / 1000));
        const parts = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
        ['clockDays','clockHours','clockMinutes','clockSeconds'].forEach((id, i) => {
            $(id).textContent = String(parts[i]).padStart(2, '0');
        });
    }
    function startRelationshipClock() {
        if (!relationshipStart) {
            relationshipStart = Date.now();
            try { localStorage.setItem(relationshipKey, String(relationshipStart)); } catch (_) {}
        }
        $('revisitCelebration').hidden = false;
        const date = new Date(relationshipStart);
        $('relationshipDate').textContent = new Intl.DateTimeFormat('pt-BR', {day:'numeric',month:'long',year:'numeric',timeZone:'America/Sao_Paulo'}).format(date);
        $('relationshipDate').setAttribute('datetime', date.toISOString());
        clearInterval(clockInterval);
        updateRelationshipClock();
        clockInterval = setInterval(updateRelationshipClock, 1000);
    }
    function makeFireworks() {
        const field = $('finalFireworks');
        field.replaceChildren();
        if (reduceMotion.matches) return;
        const places = [[12,20],[86,18],[23,73],[77,73],[48,12],[91,50],[9,49]];
        places.forEach(([x,y], j) => {
            const burst = document.createElement('div');
            burst.className = 'final-burst';
            burst.style.setProperty('--burst-left', x + '%');
            burst.style.setProperty('--burst-top', y + '%');
            for (let i = 0; i < 18; i++) {
                const spark = document.createElement('i');
                const angle = i * Math.PI*2 / 18;
                const distance = 45 + (i%3)*19;
                spark.style.setProperty('--fire-x', (Math.cos(angle)*distance) + 'px');
                spark.style.setProperty('--fire-y', (Math.sin(angle)*distance) + 'px');
                spark.style.setProperty('--fire-delay', (.28+j*.45) + 's');
                burst.append(spark);
            }
            field.append(burst);
        });
    }
    function celebrate() {
        if (!acceptedThisVisit || done.open) return;
        startRelationshipClock();
        makeFireworks();
        const field = $('celebrationParticles');
        field.replaceChildren();
        for (let i = 0; i < 55; i++) {
            const confetti = document.createElement('span');
            confetti.className = i % 3 === 0 ? 'confetti-heart' : 'confetti-flake';
            if (i % 3 === 0) confetti.textContent = '♥';
            confetti.style.setProperty('--confetti-x', Math.random()*100 + '%');
            confetti.style.setProperty('--confetti-drift', (Math.random()-.5)*180 + 'px');
            confetti.style.setProperty('--confetti-rotation', (200+Math.random()*480) + 'deg');
            confetti.style.setProperty('--confetti-size', (7+Math.random()*11) + 'px');
            confetti.style.setProperty('--confetti-color', ['#f4d285','#db7580','#fff0c6','#a74459'][i%4]);
            confetti.style.setProperty('--confetti-duration', (3+Math.random()*2.5) + 's');
            confetti.style.setProperty('--confetti-delay', Math.random()*1.7 + 's');
            field.append(confetti);
        }
        done.classList.remove('celebration-enter');
        ask.close();
        open('done');
        void done.offsetWidth;
        done.classList.add('celebration-enter');
    }
    ask.addEventListener('close', () => {
        if (!ask.open) {
            ask.classList.remove('proposal-enter');
            $('proposalParticles').replaceChildren();
        }
    });
    done.addEventListener('close', () => {
        if (!done.open) {
            done.classList.remove('celebration-enter');
            $('celebrationParticles').replaceChildren();
            $('finalFireworks').replaceChildren();
            clearInterval(clockInterval);
            clockInterval = null;
        }
    });
    $('yes').onclick = () => {
        if (!ask.open) return;
        acceptedThisVisit = true;
        celebrate();
    };
    $('revisitCelebration').onclick = celebrate;
});
