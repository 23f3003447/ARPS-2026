import React, { useEffect, useState } from "react";
import { Html5QrcodeScanner } from "html5-qrcode";

const QRCodeScanner = () => {
  const [scanResult, setScanResult] = useState(null);

  useEffect(() => {
    // Configuration for the scanner
    const scanner = new Html5QrcodeScanner("reader", {
      fps: 10, // Frames per second
      qrbox: { width: 250, height: 250 }, // Size of the scanning UI box
    });

    // Success callback
    const onScanSuccess = (decodedText) => {
      setScanResult(decodedText);
      // Stop scanning after a successful read
      scanner.clear();
    };

    // Error callback (triggered continuously if no QR is found in frame)
    const onScanFailure = (error) => {
      // We usually ignore this to avoid flooding the console
    };

    scanner.render(onScanSuccess, onScanFailure);

    // Cleanup: stop the camera when the component unmounts
    return () => {
      scanner
        .clear()
        .catch((err) => console.error("Failed to clear scanner", err));
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="w-full max-w-md bg-white rounded-lg shadow-xl p-6">
        <h2 className="text-2xl font-bold mb-4 text-center text-blue-600">
          QR Scanner
        </h2>

        {/* The scanner will render inside this div */}
        <div id="reader" className="overflow-hidden rounded-lg"></div>

        {scanResult && (
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-md">
            <p className="text-sm font-semibold text-green-700">
              Scanned Data:
            </p>
            <p className="text-gray-800 break-all">{scanResult}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 w-full bg-blue-500 hover:bg-blue-600 text-white font-bold py-2 px-4 rounded transition"
            >
              Scan Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default QRCodeScanner;
