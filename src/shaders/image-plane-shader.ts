const vertexShader = /* glsl */ `
    attribute vec3 vertex_position;
    attribute vec2 vertex_texCoord0;

    uniform mat4 matrix_model;
    uniform mat4 matrix_viewProjection;

    varying vec2 vUv0;

    void main(void) {
        vUv0 = vertex_texCoord0;
        gl_Position = matrix_viewProjection * matrix_model * vec4(vertex_position, 1.0);
    }
`;

const fragmentShader = /* glsl */ `
    precision mediump float;

    uniform sampler2D imageTex;

    varying vec2 vUv0;

    void main(void) {
        vec4 color = texture2D(imageTex, vUv0);
        if (color.a < 0.01) {
            discard;
        }
        gl_FragColor = color;
    }
`;

export { vertexShader, fragmentShader };
