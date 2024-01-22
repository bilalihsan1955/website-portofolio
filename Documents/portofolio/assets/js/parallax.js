(function() {
    // Add event listener
    document.addEventListener("mousemove", parallax);
    const elem = document.querySelector(".about-me1");
    // Magic happens here
    function parallax(e) {
        let _w = window.innerWidth / 2;
        let _h = window.innerHeight / 2;
        let _mouseX = e.clientX;
        let _mouseY = e.clientY;
        let _depth1 = `${50 - (_mouseX - _w) * 0.03}% ${
      30 - (_mouseY - _h) * 0.01
    }%`;
        let _depth2 = `${50 - (_mouseX - _w) * 0.04}% ${
      40 - (_mouseY - _h) * 0.02
    }%`;
        let _depth3 = `${50 - (_mouseX - _w) * 0.08}% ${
      10 - (_mouseY - _h) * 0.06
    }%`;
        let x = `${_depth3}, ${_depth2}, ${_depth1}`;
        console.log(x);
        elem.style.backgroundPosition = x;
    }
})();

(function() {
    // Add event listener
    document.addEventListener("mousemove", parallax);
    const elem = document.querySelector(".experienceme");
    // Magic happens here
    function parallax(e) {
        let _w = window.innerWidth / 2;
        let _h = window.innerHeight / 2;
        let _mouseX = e.clientX;
        let _mouseY = e.clientY;
        let _depth1 = `${70 - (_mouseX - _w) * 0.01}% ${
      30 - (_mouseY - _h) * 0.01
    }%`;
        let _depth2 = `${70 - (_mouseX - _w) * 0.02}% ${
      30 - (_mouseY - _h) * 0.02
    }%`;
        let _depth3 = `${60 - (_mouseX - _w) * 0.03}% ${
      30 - (_mouseY - _h) * 0.03
    }%`;
        let x = `${_depth3}, ${_depth2}, ${_depth1}`;
        console.log(x);
        elem.style.backgroundPosition = x;
    }
})();

(function() {
    // Add event listener
    document.addEventListener("mousemove", parallax);
    const elem = document.querySelector(".skillshadow");
    // Magic happens here
    function parallax(e) {
        let _w = window.innerWidth / 2;
        let _h = window.innerHeight / 2;
        let _mouseX = e.clientX;
        let _mouseY = e.clientY;
        let _depth1 = `${90 - (_mouseX - _w) * 0.015}% ${
      60 - (_mouseY - _h) * 0.01
    }%`;
        let _depth2 = `${90 - (_mouseX - _w) * 0.015}% ${
      60 - (_mouseY - _h) * 0.01
    }%`;
        let _depth3 = `${90 - (_mouseX - _w) * 0.015}% ${
      60 - (_mouseY - _h) * 0.01
    }%`;
        let x = `${_depth3}, ${_depth2}, ${_depth1}`;
        console.log(x);
        elem.style.backgroundPosition = x;
    }
})();

(function() {
    // Add event listener
    document.addEventListener("mousemove", parallax);
    const elem = document.querySelector(".kartu__text");
    // Magic happens here
    function parallax(e) {
        let _w = window.innerWidth / 2;
        let _h = window.innerHeight / 2;
        let _mouseX = e.clientX;
        let _mouseY = e.clientY;
        let _depth1 = `${60 - (_mouseX - _w) * 0.03}% ${
      70 - (_mouseY - _h) * 0.03
    }%`;
        let _depth2 = `${30 - (_mouseX - _w) * 0.03}% ${
      70 - (_mouseY - _h) * 0.04
    }%`;
        let _depth3 = `${25 - (_mouseX - _w) * 0.03}% ${
      70 - (_mouseY - _h) * 0.06
    }%`;
        let x = `${_depth3}, ${_depth2}, ${_depth1}`;
        console.log(x);
        elem.style.backgroundPosition = x;
    }
})();

const kartus = document.querySelector(".kartu");
const images = document.querySelectorAll(".kartu__img");
const backgrounds = document.querySelectorAll(".kartu__bg");
const range = 30;

// const calcValue = (a, b) => (((a * 100) / b) * (range / 100) -(range / 2)).toFixed(1);
const calcValue = (a, b) => ((a / b) * range - range / 2).toFixed(1); // thanks @alice-mx

let timeout;
document.addEventListener(
    "mousemove",
    ({ x, y }) => {
        if (timeout) {
            window.cancelAnimationFrame(timeout);
        }

        timeout = window.requestAnimationFrame(() => {
            const yValue = calcValue(y, window.innerHeight);
            const xValue = calcValue(x, window.innerWidth);

            kartus.style.transform = `rotateX(${yValue}deg) rotateY(${xValue}deg)`;

            [].forEach.call(images, (image) => {
                image.style.transform = ` translateY(${yValue}px)`;
            });

            [].forEach.call(backgrounds, (background) => {
                background.style.backgroundPosition = `${xValue * 0.45}px ${
          -yValue * 0.45
        }px`;
            });
        });
    },
    false
);