/*
 * Documents drop box form for Atlas Gate Publishing.
 *
 * Sends the tips.html form to /api/tip as JSON without reloading
 * the page: the attached file read as base64 (required, the box
 * takes documents only), the optional note saying what the
 * document is, and the optional sender details (first name,
 * last name, address, phone, email, every one optional). Shows plain
 * sending, success, and failure states in the status line next
 * to the send button. A failure always says the submission was
 * not saved and gives the outlet email address as the fallback.
 * Any error in this script leaves the plain form in place;
 * nothing here can break the page.
 */
(function () {
  var form = document.getElementById("tip-form");
  if (!form) return;
  var messageBox = document.getElementById("tip-message");
  var firstNameBox = document.getElementById("tip-first-name");
  var lastNameBox = document.getElementById("tip-last-name");
  var addressBox = document.getElementById("tip-address");
  var phoneBox = document.getElementById("tip-phone");
  var emailBox = document.getElementById("tip-email");
  var fileBox = document.getElementById("tip-file");
  var btn = document.getElementById("tip-btn");
  var status = document.getElementById("tip-status");

  var MAX_FILE_BYTES = 3 * 1024 * 1024;
  var FAIL_TEXT =
    "Something went wrong and your submission was not saved. Please email it to contact@atlasgatepublishing.com instead.";

  function fail(text) {
    btn.disabled = false;
    status.textContent = text;
  }

  function bufferToBase64(buf) {
    var bytes = new Uint8Array(buf);
    var out = "";
    var chunk = 32768;
    for (var i = 0; i < bytes.length; i += chunk) {
      out += String.fromCharCode.apply(
        null,
        bytes.subarray(i, Math.min(i + chunk, bytes.length))
      );
    }
    return btoa(out);
  }

  function readFile(file) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () {
        try {
          resolve(bufferToBase64(reader.result));
        } catch (e) {
          reject(e);
        }
      };
      reader.onerror = function () {
        reject(reader.error || new Error("read failed"));
      };
      reader.readAsArrayBuffer(file);
    });
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var message = messageBox.value.trim();
    var file = fileBox.files && fileBox.files.length ? fileBox.files[0] : null;
    if (!file) {
      status.textContent =
        "Attach the document or record you are sending first. If you have a tip but no document, email it to contact@atlasgatepublishing.com instead.";
      fileBox.focus();
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      fail(
        "That file is over 3 MB. Please attach a smaller file, or email it to contact@atlasgatepublishing.com."
      );
      return;
    }

    btn.disabled = true;
    status.textContent = "Sending...";

    var payload = {
      message: message,
      sender: {
        firstName: firstNameBox.value.trim(),
        lastName: lastNameBox.value.trim(),
        address: addressBox.value.trim(),
        phone: phoneBox.value.trim(),
        email: emailBox.value.trim(),
      },
    };

    function send() {
      fetch("/api/tip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
        .then(function (res) {
          return res
            .json()
            .catch(function () {
              return null;
            })
            .then(function (data) {
              return { ok: res.ok, data: data };
            });
        })
        .then(function (r) {
          if (r.ok && r.data && r.data.ok) {
            form.reset();
            btn.disabled = false;
            status.textContent =
              "Thank you. Your submission reached Atlas Gate Publishing and is stored privately. If you left a way to reach you, we may be in touch.";
          } else if (r.data && typeof r.data.error === "string" && r.data.error) {
            fail(r.data.error);
          } else {
            fail(FAIL_TEXT);
          }
        })
        .catch(function () {
          fail(FAIL_TEXT);
        });
    }

    readFile(file)
      .then(function (data) {
        payload.file = { name: file.name, data: data };
        send();
      })
      .catch(function () {
        fail(FAIL_TEXT);
      });
  });
})();
