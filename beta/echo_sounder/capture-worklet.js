/* Echo Sounder: hands the microphone stream to the page in frames of one ping period. */
class EchoCapture extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.length = options.processorOptions.length;
    this.buffer = new Float32Array(this.length);
    this.filled = 0;
  }

  process(inputs) {
    const input = inputs[0] && inputs[0][0];
    if (input) {
      for (let i = 0; i < input.length; i++) {
        this.buffer[this.filled++] = input[i];
        if (this.filled === this.length) {
          this.port.postMessage(this.buffer);
          this.buffer = new Float32Array(this.length);
          this.filled = 0;
        }
      }
    }
    return true;
  }
}

registerProcessor('echo-capture', EchoCapture);
