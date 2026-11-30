const contactForm = document.querySelector('#contact-form');
const formNote = document.querySelector('#form-note');
const messagesToggle = document.querySelector('#toggle-messages');
const messagesPanel = document.querySelector('#received-messages-panel');
const messagesList = document.querySelector('#messages-list');
const supabaseConfig = window.supabaseConfig || {};
const supabaseClient = window.supabase && supabaseConfig.url && supabaseConfig.anonKey &&
  !supabaseConfig.url.includes('YOUR_') && !supabaseConfig.anonKey.includes('YOUR_')
  ? window.supabase.createClient(supabaseConfig.url, supabaseConfig.anonKey)
  : null;

function escapeHtml(value) {
  const element = document.createElement('div');
  element.textContent = value == null ? '' : String(value);
  return element.innerHTML;
}

function formatTimestamp(timestamp) {
  const date = new Date(timestamp);
  return Number.isNaN(date.getTime()) ? String(timestamp) : date.toLocaleString('sk-SK');
}

async function loadMessages() {
  if (!messagesList) return;

  if (!supabaseClient) {
    messagesList.innerHTML = '<p class="messages-empty">Doplňte pripojenie k Supabase.</p>';
    return;
  }

  messagesList.innerHTML = '<p class="messages-empty">Načítavam správy...</p>';
  const { data: messages, error } = await supabaseClient
    .from('spravy')
    .select('meno, email, telefon, sprava, created_at')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Nepodarilo sa načítať správy zo Supabase:', error);
    messagesList.innerHTML = '<p class="messages-empty">Správy sa nepodarilo načítať.</p>';
    return;
  }

  if (!messages || messages.length === 0) {
    messagesList.innerHTML = '<p class="messages-empty">Zatiaľ neboli prijaté žiadne správy.</p>';
    return;
  }

  messagesList.innerHTML = messages.map((message) => `
    <article class="message-card">
      <div class="message-meta">
        <h3>${escapeHtml(message.meno)}</h3>
        <time>${escapeHtml(formatTimestamp(message.created_at))}</time>
      </div>
      <dl>
        <div><dt>Email</dt><dd>${escapeHtml(message.email)}</dd></div>
        <div><dt>Telefón</dt><dd>${escapeHtml(message.telefon)}</dd></div>
      </dl>
      <p class="message-text">${escapeHtml(message.sprava)}</p>
    </article>
  `).join('');
}

if (contactForm) {
  const messageField = contactForm.elements.message;

  if (messageField) {
    const resizeMessageField = () => {
      messageField.style.height = 'auto';
      messageField.style.height = `${Math.min(messageField.scrollHeight, 320)}px`;
    };

    messageField.addEventListener('input', resizeMessageField);
    resizeMessageField();

    const calculatorParams = new URLSearchParams(window.location.search);
    if (calculatorParams.has('calculation')) {
      const calculationLines = [
        'Zostava z kalkulačky zrubu:',
        `Druh dreva: ${calculatorParams.get('wood') || '-'}`,
        `Úžitková plocha: ${calculatorParams.get('area') || '-'} m²`,
        `Stupeň dokončenia: ${calculatorParams.get('completion') || '-'}`,
        `Hrúbka steny: ${calculatorParams.get('thickness') || '-'}`,
        `Typ stavby: ${calculatorParams.get('floors') || '-'}`,
        `Zastrešená terasa: ${calculatorParams.get('terrace') || '-'} m²`,
        `Komín a príprava na krb: ${calculatorParams.get('chimney') || '-'}`,
        `Doprava a montážny žeriav: ${calculatorParams.get('delivery') || '-'}`,
        `Zobrazenie ceny: ${calculatorParams.get('vat') || '-'}`,
        `Orientačný odhad: ${calculatorParams.get('low') || '-'} – ${calculatorParams.get('high') || '-'}`
      ];
      messageField.value = calculationLines.join('\n');
      resizeMessageField();
    }
  }

  contactForm.addEventListener('submit', async (event) => {
    if (!supabaseClient) {
      return;
    }

    event.preventDefault();

    const message = {
      meno: contactForm.elements.name.value.trim(),
      email: contactForm.elements.email.value.trim(),
      telefon: contactForm.elements.phone.value.trim(),
      sprava: contactForm.elements.message.value.trim()
    };

    const submitButton = contactForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;

    try {
      const { error } = await supabaseClient.from('spravy').insert(message);
      if (error) throw error;

      contactForm.reset();
      await loadMessages();
      if (formNote) {
        formNote.textContent = 'Správa bola úspešne odoslaná.';
        formNote.className = 'form-note form-success';
      }
    } catch (error) {
      console.error('Nepodarilo sa odoslať správu do Supabase:', error);
      if (formNote) {
        formNote.textContent = 'Správu sa nepodarilo odoslať. Skúste to znova.';
        formNote.className = 'form-note form-error';
      }
    } finally {
      submitButton.disabled = false;
    }
  });
}

if (messagesToggle && messagesPanel) {
  messagesToggle.addEventListener('click', () => {
    const shouldOpen = messagesPanel.hidden;
    messagesPanel.hidden = !shouldOpen;
    messagesToggle.setAttribute('aria-expanded', String(shouldOpen));
    messagesToggle.textContent = shouldOpen ? 'Skryť prijaté správy' : 'Zobraziť prijaté správy';
  });
}

if (messagesList) loadMessages();

const careerSection = document.querySelector('#kariera');
const careerPositionButtons = document.querySelectorAll('.career-position-button');
const careerPositionSelect = document.querySelector('#job-position');
const careerForm = document.querySelector('#job-form');
const careerFormNote = document.querySelector('#career-form-note');
const careerExperienceField = document.querySelector('#job-experience');

if (careerExperienceField) {
  const resizeExperienceField = () => {
    careerExperienceField.style.height = 'auto';
    careerExperienceField.style.height = `${careerExperienceField.scrollHeight}px`;
  };

  careerExperienceField.addEventListener('input', resizeExperienceField);
  resizeExperienceField();
}

careerPositionButtons.forEach((button) => {
  button.addEventListener('click', () => {
    if (careerPositionSelect) {
      careerPositionSelect.value = button.dataset.position || '';
    }
    const target = document.querySelector('#career-form');
    if (target) {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      target.scrollIntoView({ behavior, block: 'start' });
      window.history.replaceState(null, '', '#career-form');
      window.setTimeout(() => careerPositionSelect?.focus(), behavior === 'smooth' ? 500 : 0);
    }
  });
});

if (window.location.hash) {
  const target = document.querySelector(window.location.hash);
  if (target) {
    setTimeout(() => {
      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
      target.scrollIntoView({ behavior, block: 'start' });
    }, 100);
  }
}

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!prefersReducedMotion) {
  document.querySelectorAll('[data-page-entrance]').forEach((hero) => {
    hero.classList.add('entrance-ready');
  });
}

if (!prefersReducedMotion && 'IntersectionObserver' in window) {
  const motionItems = document.querySelectorAll([
    '.hero-badge',
    '.home-about',
    '.about-layout > *',
    '.service-card',
    '.wood-card',
    '.gallery-section',
    '.gallery-card',
    '.contact-info',
    '.contact-card',
    '.home-career-banner',
    '.career-section',
    '.career-card',
    '.career-form-card',
    '.received-messages',
    '.table-scroll'
  ].join(', '));

  if (motionItems.length) {
    document.documentElement.classList.add('motion-enabled');
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -8% 0px' });

    motionItems.forEach((item) => {
      item.classList.add('motion-item');
      observer.observe(item);
    });
  }
}

const imageLightbox = document.createElement('dialog');
imageLightbox.className = 'image-lightbox';
imageLightbox.setAttribute('aria-label', 'Zväčšený obrázok');

const enlargedImage = document.createElement('img');
const closeImageLightbox = document.createElement('button');
const previousImageButton = document.createElement('button');
const nextImageButton = document.createElement('button');
closeImageLightbox.className = 'image-lightbox-close';
closeImageLightbox.type = 'button';
closeImageLightbox.setAttribute('aria-label', 'Zatvoriť obrázok');
closeImageLightbox.textContent = '×';
previousImageButton.className = 'image-lightbox-nav image-lightbox-previous';
previousImageButton.type = 'button';
previousImageButton.setAttribute('aria-label', 'Predchádzajúca fotografia');
previousImageButton.textContent = '‹';
nextImageButton.className = 'image-lightbox-nav image-lightbox-next';
nextImageButton.type = 'button';
nextImageButton.setAttribute('aria-label', 'Nasledujúca fotografia');
nextImageButton.textContent = '›';
imageLightbox.append(closeImageLightbox, previousImageButton, enlargedImage, nextImageButton);
document.body.append(imageLightbox);

let galleryImages = [];
let currentGalleryImageIndex = -1;

function openImageLightbox(image) {
  const gallerySection = image.closest('.gallery-section');
  galleryImages = gallerySection ? [...document.querySelectorAll('.gallery-section .gallery-card img')] : [];
  currentGalleryImageIndex = galleryImages.indexOf(image);
  const hasGalleryNavigation = currentGalleryImageIndex !== -1 && galleryImages.length > 1;
  previousImageButton.hidden = !hasGalleryNavigation;
  nextImageButton.hidden = !hasGalleryNavigation;
  enlargedImage.src = image.currentSrc || image.src;
  enlargedImage.alt = image.alt;
  imageLightbox.setAttribute(
    'aria-label',
    image.alt ? `Zväčšený obrázok: ${image.alt}` : 'Zväčšený obrázok'
  );
  imageLightbox.showModal();
  closeImageLightbox.focus();
}

function showGalleryImage(index) {
  currentGalleryImageIndex = (index + galleryImages.length) % galleryImages.length;
  const image = galleryImages[currentGalleryImageIndex];
  enlargedImage.src = image.currentSrc || image.src;
  enlargedImage.alt = image.alt;
  imageLightbox.setAttribute(
    'aria-label',
    image.alt ? `Zväčšený obrázok: ${image.alt}` : 'Zväčšený obrázok'
  );
}

previousImageButton.addEventListener('click', () => showGalleryImage(currentGalleryImageIndex - 1));
nextImageButton.addEventListener('click', () => showGalleryImage(currentGalleryImageIndex + 1));

document.addEventListener('click', (event) => {
  const image = event.target.closest('img');
  if (!image || imageLightbox.contains(image)) return;

  event.preventDefault();
  openImageLightbox(image);
});

document.addEventListener('keydown', (event) => {
  if (imageLightbox.open && currentGalleryImageIndex !== -1 && galleryImages.length > 1) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      showGalleryImage(currentGalleryImageIndex - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      showGalleryImage(currentGalleryImageIndex + 1);
    }
    return;
  }

  const image = event.target.closest('img[role="button"]');
  if (!image || (event.key !== 'Enter' && event.key !== ' ')) return;

  event.preventDefault();
  openImageLightbox(image);
});

document.querySelectorAll('img').forEach((image) => {
  image.classList.add('image-zoomable');
  if (image.closest('a, button')) return;

  image.tabIndex = 0;
  image.setAttribute('role', 'button');
  image.setAttribute(
    'aria-label',
    image.alt ? `${image.alt} – otvoriť na celú obrazovku` : 'Otvoriť obrázok na celú obrazovku'
  );
});

const woodCalculatorForm = document.querySelector('#wood-calculator-form');

if (woodCalculatorForm) {
  const areaRange = document.querySelector('#area-range');
  const areaNumber = document.querySelector('#area-number');
  const terraceRange = document.querySelector('#terrace-range');
  const terraceNumber = document.querySelector('#terrace-number');
  const chimney = document.querySelector('#chimney');
  const delivery = document.querySelector('#delivery');
  const vatSwitch = document.querySelector('.vat-switch');
  const priceRange = document.querySelector('#price-range');
  const priceCaption = document.querySelector('#price-caption');
  const buildingPrice = document.querySelector('#building-price');
  const terracePrice = document.querySelector('#terrace-price');
  const additionsPrice = document.querySelector('#additions-price');
  const quoteButton = document.querySelector('#calculator-quote-button');

  const selectedInput = (name) => woodCalculatorForm.querySelector(`input[name="${name}"]:checked`);
  const selectedFactor = (name) => Number(selectedInput(name)?.dataset.factor || 1);

  const clampedNumber = (value, minimum, maximum, fallback) => {
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.min(maximum, Math.max(minimum, parsed));
  };

  const roundedHundreds = (value) => Math.round(value / 100) * 100;
  const formatEuro = (value) => new Intl.NumberFormat('sk-SK', {
    maximumFractionDigits: 0
  }).format(value) + ' €';

  const syncRange = (range, number) => {
    number.value = range.value;
  };

  const syncNumber = (range, number) => {
    if (number.value === '') return;
    const parsed = Number(number.value);
    if (!Number.isFinite(parsed)) return;
    range.value = clampedNumber(parsed, Number(range.min), Number(range.max), Number(range.value));
  };

  const normalizeNumber = (range, number) => {
    syncNumber(range, number);
    number.value = range.value;
  };

  const updateCalculator = () => {
    const area = Number(areaRange.value);
    const terraceArea = Number(terraceRange.value);
    const completion = selectedInput('completion');
    const wood = selectedInput('wood');
    const thickness = selectedInput('thickness');
    const floors = selectedInput('floors');
    const vatChoice = vatSwitch.querySelector('input[name="vat"]:checked');

    woodCalculatorForm.querySelectorAll('.wood-choice, .option-choice, .calculator-check').forEach((choice) => {
      const input = choice.querySelector('input');
      choice.classList.toggle('is-selected', Boolean(input?.checked));
    });

    const rate = Number(completion?.dataset.rate || 690);
    const woodFactor = Number(wood?.dataset.factor || 1);
    const thicknessFactor = selectedFactor('thickness');
    const floorFactor = selectedFactor('floors');
    const buildingCost = area * rate * woodFactor * thicknessFactor * floorFactor;
    const terraceCost = terraceArea * 230;
    const chimneyCost = chimney.checked ? 3200 : 0;
    const deliveryCost = delivery.checked ? 2400 : 0;
    const additionsCost = chimneyCost + deliveryCost;
    const baseCost = buildingCost + terraceCost + additionsCost;
    const vatMultiplier = vatChoice?.value === 'with' ? 1.23 : 1;

    const lowValue = roundedHundreds(baseCost * 0.92 * vatMultiplier);
    const highValue = roundedHundreds(baseCost * 1.08 * vatMultiplier);
    const displayedBuilding = buildingCost * vatMultiplier;
    const displayedTerrace = terraceCost * vatMultiplier;
    const displayedAdditions = additionsCost * vatMultiplier;

    priceRange.textContent = `${formatEuro(lowValue)} – ${formatEuro(highValue)}`;
    priceCaption.textContent = vatChoice?.value === 'with'
      ? 'Cenové rozpätie ± 8 % · cena s DPH 23 %'
      : 'Cenové rozpätie ± 8 % · cena bez DPH';
    buildingPrice.textContent = formatEuro(displayedBuilding);
    terracePrice.textContent = formatEuro(displayedTerrace);
    additionsPrice.textContent = formatEuro(displayedAdditions);

    const params = new URLSearchParams({
      calculation: '1',
      wood: wood?.value || 'Smrek',
      area: String(area),
      completion: completion?.value || 'Holostavba',
      thickness: thickness?.value || '28–32 cm',
      floors: floors?.value || 'Prízemný zrub',
      terrace: String(terraceArea),
      chimney: chimney.checked ? 'Áno (+3 200 €)' : 'Nie',
      delivery: delivery.checked ? 'Áno (+2 400 €)' : 'Nie',
      vat: vatChoice?.value === 'with' ? 'S DPH 23 %' : 'Bez DPH',
      low: formatEuro(lowValue),
      high: formatEuro(highValue)
    });
    quoteButton.href = `kontakt.html?${params.toString()}#contact-form`;
  };

  areaRange.addEventListener('input', () => syncRange(areaRange, areaNumber));
  areaNumber.addEventListener('input', () => syncNumber(areaRange, areaNumber));
  areaNumber.addEventListener('change', () => normalizeNumber(areaRange, areaNumber));
  terraceRange.addEventListener('input', () => syncRange(terraceRange, terraceNumber));
  terraceNumber.addEventListener('input', () => syncNumber(terraceRange, terraceNumber));
  terraceNumber.addEventListener('change', () => normalizeNumber(terraceRange, terraceNumber));

  woodCalculatorForm.addEventListener('input', updateCalculator);
  woodCalculatorForm.addEventListener('change', updateCalculator);
  vatSwitch.addEventListener('input', updateCalculator);
  vatSwitch.addEventListener('change', updateCalculator);
  updateCalculator();
}

closeImageLightbox.addEventListener('click', () => imageLightbox.close());
imageLightbox.addEventListener('click', (event) => {
  if (event.target === imageLightbox) imageLightbox.close();
});
