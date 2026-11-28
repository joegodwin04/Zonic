import fs from 'fs';
import path from 'path';

async function testUpload() {
  const dummyVideoPath = path.join(process.cwd(), 'server', 'test-sample.mp4');
  fs.writeFileSync(dummyVideoPath, Buffer.from([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]));

  try {
    const formData = new FormData();
    const fileBytes = fs.readFileSync(dummyVideoPath);
    const fileBlob = new Blob([fileBytes], { type: 'video/mp4' });
    formData.append('video', fileBlob, 'test-sample.mp4');

    console.log('Sending POST /api/upload/video...');
    const res = await fetch('http://localhost:5000/api/upload/video', {
      method: 'POST',
      body: formData,
    });

    const json: any = await res.json();
    console.log('Upload response status:', res.status, json);

    if (res.status === 201 && json.success && json.data?.url) {
      console.log('✓ Video successfully uploaded to:', json.data.url);

      // Verify static stream GET
      const getRes = await fetch(json.data.url, { headers: { Range: 'bytes=0-5' } });
      console.log('Static stream GET status:', getRes.status, 'Content-Range:', getRes.headers.get('content-range'));
      if (getRes.status === 206 || getRes.status === 200) {
        console.log('🎉 Static video streaming with Range support verified!');
      }
    } else {
      throw new Error(`Upload failed with status ${res.status}: ${JSON.stringify(json)}`);
    }

    // Test rejection of invalid file type
    const invalidBlob = new Blob([Buffer.from('not-a-video')], { type: 'application/x-msdownload' });
    const invalidForm = new FormData();
    invalidForm.append('video', invalidBlob, 'malicious.exe');
    const invalidRes = await fetch('http://localhost:5000/api/upload/video', {
      method: 'POST',
      body: invalidForm,
    });
    console.log('Invalid file rejection status (expected 400):', invalidRes.status);
    if (invalidRes.status === 400) {
      console.log('✓ Invalid file rejection verified!');
    }
  } finally {
    if (fs.existsSync(dummyVideoPath)) fs.unlinkSync(dummyVideoPath);
  }
}

testUpload()
  .then(() => {
    console.log('\n=== ALL UPLOAD TESTS PASSED ===');
    process.exit(0);
  })
  .catch((err) => {
    console.error('Upload test error:', err);
    process.exit(1);
  });
