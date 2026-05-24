function renderAddBinModal(nextId) {
  return `
    <dialog class="modal" id="addBinModal">
      <form id="addBinForm" class="modal-body">
        <header class="modal-head">
          <h2>Register new bin</h2>
          <button type="button" class="modal-close" id="closeAddBin" aria-label="Close">&times;</button>
        </header>
        <label class="field">
          <span>Bin ID</span>
          <input name="id" type="text" placeholder="${escapeHtml(nextId || 'B-13')}" />
        </label>
        <label class="field">
          <span>Location name</span>
          <input name="location" type="text" required placeholder="e.g. North Park Gate" />
        </label>
        <label class="field-row">
          <label class="field"><span>Latitude</span><input name="lat" type="number" step="any" required placeholder="28.6139" /></label>
          <label class="field"><span>Longitude</span><input name="lng" type="number" step="any" required placeholder="77.2090" /></label>
        </label>
        <label class="field">
          <span>Waste type</span>
          <select name="wasteType">
            <option value="general">General</option>
            <option value="recyclable">Recyclable</option>
            <option value="organic">Organic</option>
            <option value="hazardous">Hazardous</option>
          </select>
        </label>
        <p class="modal-hint">After registration, point your ESP32 sensor at this bin ID via the sensor API.</p>
        <footer class="modal-foot">
          <button type="button" class="btn btn-secondary" id="cancelAddBin">Cancel</button>
          <button type="submit" class="btn btn-primary">Add bin</button>
        </footer>
      </form>
    </dialog>`;
}

function bindAddBinModal(onSuccess) {
  const modal = document.getElementById('addBinModal');
  if (!modal) return;
  const close = () => modal.close();
  document.getElementById('openAddBin')?.addEventListener('click', () => modal.showModal());
  document.getElementById('closeAddBin')?.addEventListener('click', close);
  document.getElementById('cancelAddBin')?.addEventListener('click', close);
  document.getElementById('addBinForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const submitBtn = e.target.querySelector('button[type="submit"]');
    UI.setLoading(submitBtn, true);
    try {
      await API.createBin({
        id: fd.get('id') || undefined,
        location: fd.get('location'),
        lat: fd.get('lat'),
        lng: fd.get('lng'),
        wasteType: fd.get('wasteType'),
      });
      close();
      UI.toast('Bin registered successfully', 'success');
      onSuccess();
    } catch (err) {
      UI.toast(err.message, 'error');
    } finally {
      UI.setLoading(submitBtn, false);
    }
  });
}

window.renderAddBinModal = renderAddBinModal;
window.bindAddBinModal = bindAddBinModal;
