const dateForm = document.getElementById('appointment-date-form');

if (dateForm) {
    const config = JSON.parse(document.getElementById('appointments-config').textContent);
    const dateInput = dateForm.querySelector('input[name="date"]');
    const slotsSelect = document.querySelector('select[name="time"]');
    const bookingForm = slotsSelect?.closest('form');
    const bookingDate = bookingForm?.querySelector('input[name="date"]');
    const bookingButton = bookingForm?.querySelector('[data-submit]');
    const status = document.getElementById('appointment-slots-status');
    const showButton = dateForm.querySelector('button[type="submit"]');

    const clearSlots = () => {
        slotsSelect.replaceChildren(new Option(config.selectSlot, ''));
        bookingButton.disabled = true;
    };

    dateInput.addEventListener('change', clearSlots);

    dateForm.addEventListener('submit', async event => {
        event.preventDefault();
        if (!dateInput.reportValidity()) return;

        showButton.disabled = true;
        clearSlots();
        status.textContent = config.loading;
        try {
            const url = new URL(window.location.href);
            url.searchParams.set('date', dateInput.value);
            const response = await fetch(url, {
                cache: 'no-store',
                headers: { Accept: 'application/json' },
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);

            const data = await response.json();
            const options = [new Option(config.selectSlot, '')];
            for (const slot of data.slots) {
                const label = config.slotOption
                    .replace(':time', slot.time)
                    .replace(':available', slot.available);
                const option = new Option(label, slot.time);
                option.disabled = slot.available < 1;
                options.push(option);
            }

            slotsSelect.replaceChildren(...options);
            bookingDate.value = data.date;
            bookingButton.disabled = !data.slots.some(slot => slot.available > 0);
            status.textContent = data.slots.length ? config.updated : config.empty;
        } catch (error) {
            status.textContent = config.failed;
            console.error('[appointments] slot lookup failed', error?.message ?? error);
        } finally {
            showButton.disabled = false;
        }
    });
}
