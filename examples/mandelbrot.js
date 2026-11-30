/*
 * Chalkboard v3.2.0 Fourier - Mandelbrot Set Example
 *
 * This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/.
 */

// Initialize the JavaScript Canvas API
const ctx = document.getElementById("canvas").getContext("2d");
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
const ratio = canvas.width / canvas.height;

// Initialize Chalkboard
const cb = Chalkboard;

// The Mandelbrot set will be rendered using an ImageData object from the Canvas API
const imageData = ctx.createImageData(canvas.width, canvas.height);
const pixels = imageData.data;

// The fractal will be colored by how many iterations it's gone through at a point, using the "inferno" color map
// The colors for every iteration count are computed once here, then turned from "rgb(r, g, b)" strings into [r, g, b] arrays
const maxIterations = 100; // The maximum iterations intended to be evaluated
const colors = [];
for (let i = 0; i <= maxIterations; i++) colors.push(cb.plot.colormap("inferno", cb.real.sqrt(i / maxIterations)).match(/\d+/g).map(Number));
colors[maxIterations] = [0, 0, 0]; // Points that never diverged are inside the set, which is colored black

const main = () => {
    for (let x = 0; x < canvas.width; x++) {
        for (let y = 0; y < canvas.height; y++) {
            // The complex numbers from the Mandelbrot set's definition (see: lines 32-34), z and c
            let z = cb.comp.init(cb.numb.map(x, [0, canvas.width], [-2 * ratio, 2 * ratio]), cb.numb.map(y, [0, canvas.height], [-2, 2]));
            let c = cb.comp.init(cb.numb.map(x, [0, canvas.width], [-2 * ratio, 2 * ratio]), cb.numb.map(y, [0, canvas.height], [-2, 2]));
            
            let currIteration = 0;    // The current iteration of the fractal
            
            while (currIteration < maxIterations) {
                // The definition of the Mandelbrot set is f(z) = z^2 + c
                // But here we've used f(z) = z^4 + c which produces interesting three-fold symmetry
                z = cb.comp.add(cb.comp.pow(z, 4), c);

                // Of course we can't keep iterating infinitely, so we'll just round infinity down to 2
                if (cb.comp.magsq(z) > 4) break;

                // Keep iterating if the point has not diverged yet
                currIteration++;
            }

            // Color the point based on how many iterations it's gone through
            const color = colors[currIteration];
            let px = (x + y * canvas.width) * 4;
            pixels[px + 0] = color[0];
            pixels[px + 1] = color[1];
            pixels[px + 2] = color[2];
            pixels[px + 3] = 255;
        }
    }
    ctx.putImageData(imageData, 0, 0);
};
main();
