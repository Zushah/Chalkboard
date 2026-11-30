/*
 * Chalkboard v3.2.0 Fourier - Newton's Method Example
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

// Initialize the JavaScript Canvas API
const ctx = document.getElementById("canvas").getContext("2d");
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// Initialize Chalkboard
const cb = Chalkboard;

const main = () => {
    // Color the plotted functions with the Chart.js color palette, starting from its first color again on every click
    cb.plot.colorpaletteConfig("chartjs");

    // Random fourth-degree polynomial
    const f = cb.real.randomPolynomial(4, -3, 3);

    // Newton's method's solution and tangent line
    const root = cb.calc.Newton(f, [-5, 5]);
    const y = cb.real.define((x) => cb.calc.dfdx(f, root) * (x - root) + cb.real.val(f, root)); 

    // Clear the canvas and draw the xy-plane
    ctx.fillStyle = "rgb(255, 255, 255)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    cb.plot.xyplane({ lineWidth: 2 });

    // Draw the polynomial
    cb.plot.definition(f, { lineWidth: 5 });
    
    // Draw the solution and the tangent line if the solution is correct
    ctx.fillStyle = "rgb(0, 0, 0)";
    ctx.font = "50px Times New Roman";
    if (cb.real.val(f, root).toFixed(1) == 0) {
        ctx.fillText("A possible root is at x = " + root.toFixed(2), 20, 70);
        cb.plot.definition(y, { lineWidth: 5 });
        ctx.save();
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.beginPath();
        ctx.fillStyle = "rgb(0, 0, 0)";
        ctx.ellipse(root * 100, 0, 5, 5, 0, 0, cb.PI(2));
        ctx.fill();
        ctx.restore();
    } else ctx.fillText("A possible root was not found", 20, 70);
};
main();
canvas.addEventListener("click", main);
