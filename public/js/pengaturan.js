document.addEventListener('DOMContentLoaded', () => {
  const currentUser = ApiClient.getUser();
  const navUserEl = document.getElementById('nav-user-name');
  if (currentUser && navUserEl) {
    navUserEl.textContent = currentUser.nama_pengguna;
  }

  if (!window.SportifySidebar) {
    return;
  }

  const radios = document.querySelectorAll('input[name="sidebar-mode"]');
  const activeMode = window.SportifySidebar.getMode();

  radios.forEach((radio) => {
    radio.checked = radio.value === activeMode;

    radio.addEventListener('change', () => {
      if (radio.checked && window.SportifySidebar) {
        window.SportifySidebar.setMode(radio.value);
      }
    });
  });
});

document.addEventListener('DOMContentLoaded', async () => {
  const statusEl = document.getElementById('custom-key-status');
  const formEl = document.getElementById('custom-key-form');
  const radioGemini = document.getElementById('radio-provider-gemini');
  const radioGroq = document.getElementById('radio-provider-groq');
  const labelGemini = document.getElementById('label-provider-gemini');
  const labelGroq = document.getElementById('label-provider-groq');
  const providerHintEl = document.getElementById('custom-key-provider-hint');
  const inputApiKey = document.getElementById('input-api-key');
  const inputApiPassword = document.getElementById('input-api-password');
  const btnSave = document.getElementById('btn-custom-key-save');
  const btnDelete = document.getElementById('btn-custom-key-delete');
  const messageEl = document.getElementById('custom-key-message');

  if (
    !statusEl ||
    !formEl ||
    !radioGemini ||
    !radioGroq ||
    !providerHintEl ||
    !inputApiKey ||
    !inputApiPassword ||
    !btnSave ||
    !btnDelete ||
    !messageEl
  ) {
    return;
  }

  const ERROR_MESSAGE_CLASSES = [
    'p-3',
    'rounded-field',
    'bg-sp-down-soft',
    'text-sp-down',
    'text-xs',
    'font-medium'
  ];

  const SUCCESS_MESSAGE_CLASSES = [
    'p-3',
    'rounded-field',
    'bg-sp-up-soft',
    'text-sp-up',
    'text-xs',
    'font-medium'
  ];

  let isSubmitting = false;

  function clearMessage() {
    messageEl.textContent = '';
    messageEl.className = 'hidden';
  }

  function showMessage(text, type) {
    const appliedClasses = type === 'success' ? SUCCESS_MESSAGE_CLASSES : ERROR_MESSAGE_CLASSES;
    messageEl.className = appliedClasses.join(' ');
    messageEl.textContent = text;
  }

  function setButtonsBusy(busy) {
    isSubmitting = Boolean(busy);
    btnSave.disabled = isSubmitting;
    btnDelete.disabled = isSubmitting;
    btnSave.classList.toggle('opacity-60', isSubmitting);
    btnSave.classList.toggle('cursor-not-allowed', isSubmitting);
    btnDelete.classList.toggle('opacity-60', isSubmitting);
    btnDelete.classList.toggle('cursor-not-allowed', isSubmitting);
  }

  function setRadioDisabledState(radioEl, labelEl, disabled) {
    radioEl.disabled = disabled;
    if (labelEl) {
      labelEl.classList.toggle('opacity-60', disabled);
      labelEl.classList.toggle('cursor-not-allowed', disabled);
      labelEl.classList.toggle('cursor-pointer', !disabled);
    }
  }

  function formatProviderLabel(provider) {
    if (provider === 'groq') return 'Groq';
    return 'Gemini';
  }

  function applyKeyStateToForm(data) {
    if (data && data.configured) {
      const providerLabel = formatProviderLabel(data.provider);
      const baseStatus = `${providerLabel} ${data.maskedKey || ''}`.trim();
      statusEl.textContent =
        data.usable === false
          ? `${baseStatus} Key tersimpan tidak dapat dibaca. Ganti atau hapus key ini.`
          : baseStatus;

      const isGemini = data.provider === 'gemini';
      radioGemini.checked = isGemini;
      radioGroq.checked = !isGemini;

      setRadioDisabledState(radioGemini, labelGemini, !isGemini);
      setRadioDisabledState(radioGroq, labelGroq, isGemini);

      providerHintEl.classList.remove('hidden');
      btnSave.textContent = 'Ganti';
      btnDelete.classList.remove('hidden');
    } else {
      statusEl.textContent = 'Belum ada key custom.';
      radioGemini.checked = true;
      radioGroq.checked = false;

      setRadioDisabledState(radioGemini, labelGemini, false);
      setRadioDisabledState(radioGroq, labelGroq, false);

      providerHintEl.classList.add('hidden');
      btnSave.textContent = 'Simpan';
      btnDelete.classList.add('hidden');
    }
  }

  async function refreshCustomKeyStatus() {
    try {
      const res = await ApiClient.request('/api/chatbot/custom-key', {
        method: 'GET'
      });
      applyKeyStateToForm(res && res.data ? res.data : { configured: false });
    } catch (err) {
      showMessage(
        err && err.message ? err.message : 'Gagal memuat status API key custom.',
        'error'
      );
    }
  }

  formEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    clearMessage();

    const provider = radioGroq.checked ? 'groq' : 'gemini';
    const apiKey = inputApiKey.value;
    const password = inputApiPassword.value;

    setButtonsBusy(true);

    try {
      await ApiClient.request('/api/chatbot/custom-key', {
        method: 'PUT',
        body: JSON.stringify({
          provider,
          apiKey,
          password
        })
      });

      showMessage('Key custom berhasil disimpan.', 'success');
    } catch (err) {
      showMessage(
        err && err.message ? err.message : 'Gagal menyimpan key custom.',
        'error'
      );
    } finally {
      inputApiKey.value = '';
      inputApiPassword.value = '';
      setButtonsBusy(false);
      await refreshCustomKeyStatus();
    }
  });

  btnDelete.addEventListener('click', async () => {
    if (isSubmitting) return;

    const confirmed = window.confirm(
      'Hapus key custom? Pilihan model Custom di chatbot akan hilang.'
    );
    if (!confirmed) return;

    clearMessage();

    const password = inputApiPassword.value;
    if (!password || !password.trim()) {
      showMessage('Isi Password akun terlebih dahulu, lalu klik Hapus lagi.', 'error');
      inputApiPassword.focus();
      return;
    }

    setButtonsBusy(true);

    try {
      await ApiClient.request('/api/chatbot/custom-key', {
        method: 'DELETE',
        body: JSON.stringify({
          password
        })
      });

      showMessage('Key custom berhasil dihapus.', 'success');
    } catch (err) {
      showMessage(
        err && err.message ? err.message : 'Gagal menghapus key custom.',
        'error'
      );
    } finally {
      inputApiKey.value = '';
      inputApiPassword.value = '';
      setButtonsBusy(false);
      await refreshCustomKeyStatus();
    }
  });

  await refreshCustomKeyStatus();
});