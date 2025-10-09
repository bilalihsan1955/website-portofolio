import { Canvas } from '@react-three/fiber'
import { useGLTF, Grid, Text, Html } from '@react-three/drei'
import { useRef, useEffect, useState, Suspense, createContext, useContext } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import './App.css';

// Context for sharing character position
const CharacterContext = createContext(null)

// 🎮 HALAMAN CHARACTER CONTROLLER
function CharacterControllerPage({ onNavigate }) {
  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <Canvas
        camera={{ position: [0, 4, 10], fov: 60 }}
      >
        <Suspense fallback={<Html center><div style={{ color: 'white' }}>Loading Character...</div></Html>}>
          <CharacterScene />
        </Suspense>
      </Canvas>

      {/* Navigation */}
      <button 
        onClick={() => onNavigate('home')}
        style={{
          position: 'absolute',
          top: '20px',
          left: '20px',
          padding: '12px 20px',
          background: 'rgba(0, 0, 0, 0.8)',
          color: 'white',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          borderRadius: '8px',
          cursor: 'pointer',
          backdropFilter: 'blur(10px)',
          fontFamily: 'Arial, sans-serif',
          fontSize: '14px',
          transition: 'all 0.3s',
          zIndex: 1000
        }}
      >
        ← Back to Home
      </button>

      {/* Animation Status */}
      <div style={{
        position: 'absolute',
        top: '80px',
        left: '20px',
        background: 'rgba(0, 0, 0, 0.8)',
        color: 'white',
        padding: '15px',
        borderRadius: '8px',
        fontFamily: 'Arial, sans-serif',
        fontSize: '12px',
        zIndex: 1000
      }} id="animation-status">
        pose_chapeau: true
      </div>

      {/* Controls Info */}
      <div style={{
        position: 'absolute',
        bottom: '20px',
        left: '20px',
        background: 'rgba(0, 0, 0, 0.8)',
        color: 'white',
        padding: '15px',
        borderRadius: '8px',
        fontFamily: 'Arial, sans-serif',
        fontSize: '12px',
        zIndex: 1000
      }}>
        <div><strong>Movement (Camera-Relative):</strong></div>
        <div>W: Forward | S: Backward</div>
        <div>A: Left | D: Right</div>
        <div>Shift: Run</div>
        <div style={{ marginTop: '10px' }}><strong>Camera:</strong></div>
        <div>Drag Mouse: Rotate Camera</div>
        <div>Mouse Wheel: Zoom In/Out</div>
      </div>
    </div>
  )
}

// 🎯 CHARACTER SCENE COMPONENT
function CharacterScene() {
  const [characterState, setCharacterState] = useState({
    position: { x: 0, y: 0, z: 0 },
    rotation: 0
  })

  return (
    <CharacterContext.Provider value={{ characterState, setCharacterState }}>
      <color attach="background" args={['#0f1f3d']} />

      {/* Environment */}
      <Grid
        position={[0, 0, 0]}
        args={[30, 30]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#2a4d7a"
        sectionSize={5}
        sectionThickness={1}
        sectionColor="#9C77E7"
        fadeDistance={40}
        infiniteGrid={true}
      />

      {/* Lighting */}
      <ambientLight intensity={0.8} />
      <directionalLight
        position={[10, 15, 10]}
        intensity={1}
        castShadow
      />

      {/* Character */}
      <ControllableCharacter />

      {/* Camera Controls - follows character */}
      <CameraController />
    </CharacterContext.Provider>
  )
}

// 🚶 CONTROLLABLE CHARACTER COMPONENT - CAMERA-RELATIVE MOVEMENT
function ControllableCharacter() {
  const { scene, animations, materials } = useGLTF('/model/model.gltf')
  const characterRef = useRef()
  const mixerRef = useRef()
  const { setCharacterState } = useContext(CharacterContext)

  const [position, setPosition] = useState({ x: 0, y: 0, z: 0 })
  const [rotation, setRotation] = useState(Math.PI)
  const [movement, setMovement] = useState('idle')
  const [animationsState, setAnimationsState] = useState({
    course_chapeau: false,
    pose_chapeau: true
  })

  // Current animation action reference
  const currentAnimationAction = useRef(null)

  // Keyboard state
  const keys = useRef({
    KeyW: false,
    KeyS: false,
    KeyA: false,
    KeyD: false,
    ShiftLeft: false
  })

  // Movement state dengan delay
  const movementTimeoutRef = useRef(null)

  // Setup animation system
  useEffect(() => {
    console.log('🎬 Available animations:', animations?.map(anim => anim.name))

    if (animations && animations.length > 0) {
      mixerRef.current = new THREE.AnimationMixer(scene)
      console.log('✅ Animation mixer created')
      
      // Apply initial pose animation
      applyModelAnimations({ course_chapeau: false, pose_chapeau: true })
    }
  }, [animations, scene])

  // Setup keyboard listeners
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (keys.current.hasOwnProperty(event.code)) {
        keys.current[event.code] = true
        handleMovementChange()
      }
    }

    const handleKeyUp = (event) => {
      if (keys.current.hasOwnProperty(event.code)) {
        keys.current[event.code] = false
        handleMovementChange()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      if (movementTimeoutRef.current) {
        clearTimeout(movementTimeoutRef.current)
      }
    }
  }, [])

  // Handle movement change dengan delay
  const handleMovementChange = () => {
    const { KeyW, KeyS, KeyA, KeyD } = keys.current
    const moving = KeyW || KeyS || KeyA || KeyD

    // Clear previous timeout
    if (movementTimeoutRef.current) {
      clearTimeout(movementTimeoutRef.current)
    }

    if (moving) {
      // Immediately set moving state when starting to move
      const newState = {
        course_chapeau: true,
        pose_chapeau: false
      }
      setAnimationsState(newState)
      applyModelAnimations(newState)
      updateAnimationUI(newState)
    } else {
      // Delay when stopping to prevent flickering
      movementTimeoutRef.current = setTimeout(() => {
        const newState = {
          course_chapeau: false,
          pose_chapeau: true
        }
        setAnimationsState(newState)
        applyModelAnimations(newState)
        updateAnimationUI(newState)
      }, 200)
    }
  }

  // Update animation UI
  const updateAnimationUI = (state) => {
    const animationElement = document.getElementById('animation-status')
    if (animationElement) {
      const currentState = state || animationsState
      if (currentState.course_chapeau) {
        animationElement.innerHTML = 'course_chapeau: true (LOOPING)'
        animationElement.style.color = '#00ff00'
      } else {
        animationElement.innerHTML = 'pose_chapeau: true (LOOPING)'
        animationElement.style.color = '#9C77E7'
      }
    }
  }

  // Apply animations to the model dengan LOOPING yang benar
  const applyModelAnimations = (animationState) => {
    if (!mixerRef.current || !animations) return

    let targetAnimation = null

    if (animationState.course_chapeau) {
      targetAnimation = animations.find(anim =>
        anim.name.toLowerCase().includes('course') ||
        anim.name.toLowerCase().includes('walk') ||
        anim.name.toLowerCase().includes('run') ||
        anim.name.toLowerCase().includes('move')
      ) || animations[0]
      console.log('🏃 Playing WALK animation:', targetAnimation?.name, 'course_chapeau: true, pose_chapeau: false')
    } else if (animationState.pose_chapeau) {
      targetAnimation = animations.find(anim =>
        anim.name.toLowerCase().includes('pose') ||
        anim.name.toLowerCase().includes('idle') ||
        anim.name.toLowerCase().includes('stand')
      ) || animations[0]
      console.log('🧍 Playing IDLE animation:', targetAnimation?.name, 'course_chapeau: false, pose_chapeau: true')
    }

    // Play animation dengan LOOPING INFINITE
    if (targetAnimation) {
      // Check if already playing the same animation
      if (currentAnimationAction.current &&
          currentAnimationAction.current.getClip() === targetAnimation &&
          currentAnimationAction.current.isRunning()) {
        console.log('⏭️ Animation already playing, skipping...')
        return
      }

      // Stop previous animation with crossfade
      if (currentAnimationAction.current) {
        currentAnimationAction.current.fadeOut(0.2)
      }

      const action = mixerRef.current.clipAction(targetAnimation)

      // Configure looping properties
      action.reset()
      action.loop = THREE.LoopRepeat
      action.repetitions = Infinity
      action.clampWhenFinished = false
      action.enabled = true
      action.paused = false
      action.timeScale = 1.5
      action.weight = 1

      // Start playing
      action.fadeIn(0.2)
      action.play()

      currentAnimationAction.current = action

      console.log('✅ Animation started - Duration:', targetAnimation.duration.toFixed(2), 's, Loop: LoopRepeat, Repetitions: Infinity')
    }

    // Apply visual effects
    applyVisualEffects(animationState)
  }

  // Apply visual effects to materials
  const applyVisualEffects = (animationState) => {
    if (!materials) return

    Object.entries(materials).forEach(([name, material]) => {
      if (name.toLowerCase().includes('chapeau') || name.toLowerCase().includes('hat') || name.toLowerCase().includes('cap')) {
        if (animationState.course_chapeau) {
          material.emissive = new THREE.Color(0x00ff00)
          material.emissiveIntensity = 0.4
        } else if (animationState.pose_chapeau) {
          material.emissive = new THREE.Color(0x9C77E7)
          material.emissiveIntensity = 0.3
        }
      }
    })
  }

  // Movement animation frame - CAMERA-RELATIVE MOVEMENT
  useFrame((state, delta) => {
    if (!characterRef.current) return

    // Update animation mixer - CRITICAL for looping
    if (mixerRef.current) {
      mixerRef.current.update(delta)
    }

    // Keep animation alive - force restart if stopped
    if (currentAnimationAction.current) {
      const action = currentAnimationAction.current

      if (!action.isRunning() || action.paused) {
        console.warn('⚠️ Animation stopped unexpectedly! Forcing restart...')
        action.paused = false
        action.enabled = true
        action.loop = THREE.LoopRepeat
        action.repetitions = Infinity
        action.timeScale = 1.5
        action.play()
      }

      // Double-check loop settings every frame
      if (action.loop !== THREE.LoopRepeat || action.repetitions !== Infinity) {
        console.warn('⚠️ Loop settings changed! Resetting...')
        action.loop = THREE.LoopRepeat
        action.repetitions = Infinity
      }
    }

    const { KeyW, KeyS, KeyA, KeyD, ShiftLeft } = keys.current

    // Speed settings
    const baseSpeed = 0.04
    const speed = ShiftLeft ? baseSpeed * 1.8 : baseSpeed

    let newX = position.x
    let newZ = position.z
    let newRotation = rotation

    const moving = KeyW || KeyS || KeyA || KeyD
    let newMovement = 'idle'

    // CAMERA-RELATIVE MOVEMENT
    if (moving) {
      newMovement = ShiftLeft ? 'running' : 'walking'

      // Get camera angle (yaw only, ignore pitch)
      const camera = state.camera
      const cameraDirection = new THREE.Vector3()
      camera.getWorldDirection(cameraDirection)
      const cameraAngle = Math.atan2(cameraDirection.x, cameraDirection.z)

      // Calculate movement direction relative to camera
      let moveAngle = 0

      if (KeyW && !KeyS && !KeyA && !KeyD) {
        // Forward
        moveAngle = cameraAngle
      } else if (KeyS && !KeyW && !KeyA && !KeyD) {
        // Backward
        moveAngle = cameraAngle + Math.PI
      } else if (KeyA && !KeyD && !KeyW && !KeyS) {
        // Left
        moveAngle = cameraAngle + Math.PI / 2
      } else if (KeyD && !KeyA && !KeyW && !KeyS) {
        // Right
        moveAngle = cameraAngle - Math.PI / 2
      } else if (KeyW && KeyA) {
        // Forward-Left
        moveAngle = cameraAngle + Math.PI / 4
      } else if (KeyW && KeyD) {
        // Forward-Right
        moveAngle = cameraAngle - Math.PI / 4
      } else if (KeyS && KeyA) {
        // Backward-Left
        moveAngle = cameraAngle + Math.PI * 3 / 4
      } else if (KeyS && KeyD) {
        // Backward-Right
        moveAngle = cameraAngle - Math.PI * 3 / 4
      }

      // Apply movement
      newX += Math.sin(moveAngle) * speed
      newZ += Math.cos(moveAngle) * speed

      // Character faces movement direction
      newRotation = moveAngle
    }

    // Update states
    setMovement(newMovement)

    if (newX !== position.x || newZ !== position.z) {
      setPosition({ x: newX, y: 0, z: newZ })
    }
    if (newRotation !== rotation) {
      setRotation(newRotation)
    }

    // Update character state for camera
    setCharacterState({
      position: { x: newX, y: 0, z: newZ },
      rotation: newRotation
    })

    // Apply to character
    characterRef.current.position.set(newX, position.y, newZ)
    characterRef.current.rotation.y = newRotation

    // Bounce animation when moving
    if (moving) {
      const bounceSpeed = ShiftLeft ? 10 : 8
      const bounceHeight = ShiftLeft ? 0.03 : 0.02
      const bounce = Math.sin(state.clock.elapsedTime * bounceSpeed) * bounceHeight
      characterRef.current.position.y = bounce
    } else {
      characterRef.current.position.y = 0
    }
  })

  return (
    <group ref={characterRef}>
      <primitive object={scene} scale={2} />
      
      {/* Movement indicator */}
      <Text
        position={[0, 2.5, 0]}
        color={movement === 'running' ? '#ff6b6b' : movement === 'walking' ? '#4ecdc4' : '#9C77E7'}
        fontSize={0.3}
        anchorX="center"
        anchorY="middle"
      >
        {movement.toUpperCase()}
      </Text>

      {/* Animation indicator */}
      <Text
        position={[0, 3.0, 0]}
        color={animationsState.course_chapeau ? '#00ff00' : '#9C77E7'}
        fontSize={0.2}
        anchorX="center"
        anchorY="middle"
      >
        {animationsState.course_chapeau ? 'COURSE_CHAPEAU (LOOPING)' : 'POSE_CHAPEAU (LOOPING)'}
      </Text>

      {/* Arrow indicator */}
      <ArrowIndicator rotation={rotation} movement={movement} />

      {/* Movement direction indicator - CAMERA RELATIVE */}
      <Text
        position={[0, 1.8, 0]}
        color="#ffff00"
        fontSize={0.15}
        anchorX="center"
        anchorY="middle"
      >
        {keys.current.KeyW && keys.current.KeyA && '↖'}
        {keys.current.KeyW && keys.current.KeyD && '↗'}
        {keys.current.KeyS && keys.current.KeyA && '↙'}
        {keys.current.KeyS && keys.current.KeyD && '↘'}
        {keys.current.KeyW && !keys.current.KeyA && !keys.current.KeyD && '↑'}
        {keys.current.KeyS && !keys.current.KeyA && !keys.current.KeyD && '↓'}
        {keys.current.KeyA && !keys.current.KeyW && !keys.current.KeyS && '←'}
        {keys.current.KeyD && !keys.current.KeyW && !keys.current.KeyS && '→'}
      </Text>

      {/* Animation visual effects */}
      {animationsState.course_chapeau && (
        <pointLight position={[0, 2, 0]} color="#00ff00" intensity={0.8} distance={4} />
      )}
      
      {animationsState.pose_chapeau && (
        <pointLight position={[0, 1.5, 0]} color="#9C77E7" intensity={0.5} distance={3} />
      )}
    </group>
  )
}

// 🎥 CAMERA CONTROLLER - Follows Character with Mouse Control
function CameraController() {
  const { camera, gl } = useThree()
  const { characterState } = useContext(CharacterContext)

  // Camera offset and rotation
  const cameraOffset = useRef({ distance: 10, height: 4, angle: 0 })
  const isDragging = useRef(false)
  const lastMouseX = useRef(0)

  useEffect(() => {
    const canvas = gl.domElement

    const handleMouseDown = (e) => {
      if (e.button === 0) { // Left click
        isDragging.current = true
        lastMouseX.current = e.clientX
      }
    }

    const handleMouseMove = (e) => {
      if (isDragging.current) {
        const deltaX = e.clientX - lastMouseX.current
        cameraOffset.current.angle -= deltaX * 0.005
        lastMouseX.current = e.clientX
      }
    }

    const handleMouseUp = () => {
      isDragging.current = false
    }

    const handleWheel = (e) => {
      e.preventDefault()
      cameraOffset.current.distance += e.deltaY * 0.01
      cameraOffset.current.distance = Math.max(3, Math.min(20, cameraOffset.current.distance))
    }

    canvas.addEventListener('mousedown', handleMouseDown)
    canvas.addEventListener('mousemove', handleMouseMove)
    canvas.addEventListener('mouseup', handleMouseUp)
    canvas.addEventListener('wheel', handleWheel, { passive: false })

    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown)
      canvas.removeEventListener('mousemove', handleMouseMove)
      canvas.removeEventListener('mouseup', handleMouseUp)
      canvas.removeEventListener('wheel', handleWheel)
    }
  }, [gl])

  useFrame(() => {
    if (!characterState) return

    const { position } = characterState
    const { distance, height, angle } = cameraOffset.current

    // Calculate camera position relative to character
    const cameraX = position.x + Math.sin(angle) * distance
    const cameraZ = position.z + Math.cos(angle) * distance
    const cameraY = position.y + height

    // Smooth camera follow
    camera.position.lerp(new THREE.Vector3(cameraX, cameraY, cameraZ), 0.1)

    // Look at character
    const lookAtTarget = new THREE.Vector3(position.x, position.y + 2, position.z)
    camera.lookAt(lookAtTarget)
  })

  return null
}

// ✅ COMPONENT ARROW INDICATOR
function ArrowIndicator({ rotation, movement }) {
  const arrowRef = useRef()
  
  // Warna berdasarkan movement state
  const getArrowColor = () => {
    switch (movement) {
      case 'running': return '#ff6b6b'
      case 'walking': return '#4ecdc4'
      default: return '#9C77E7'
    }
  }

  return (
    <group ref={arrowRef} rotation={[0, rotation, 0]}>
      <arrowHelper 
        args={[
          new THREE.Vector3(0, 0, 1),
          new THREE.Vector3(0, 0.8, 0), 
          1.2, 
          getArrowColor()
        ]} 
      />
      
      {/* Forward indicator dot di depan karakter */}
      <mesh position={[0, 0.5, 0.8]}>
        <sphereGeometry args={[0.1, 8, 8]} />
        <meshBasicMaterial color={getArrowColor()} />
      </mesh>
    </group>
  )
}

// 🏠 HOME PAGE
function HomePage({ onNavigate }) {
  return (
    <div style={{
      width: '100vw',
      height: '100vh',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      color: 'white',
      fontFamily: 'Arial, sans-serif'
    }}>
      <h1 style={{ fontSize: '3rem', marginBottom: '20px' }}>3D Character Controller</h1>
      <p style={{ fontSize: '1.2rem', marginBottom: '40px' }}>Cardinal Directions Only</p>
      
      <button 
        onClick={() => onNavigate('character-controller')}
        style={{
          padding: '20px 40px',
          fontSize: '1.2rem',
          background: 'rgba(156, 119, 231, 0.3)',
          color: 'white',
          border: '2px solid #9C77E7',
          borderRadius: '15px',
          cursor: 'pointer',
          backdropFilter: 'blur(10px)',
          transition: 'all 0.3s',
          minWidth: '250px'
        }}
      >
        🎮 Start Character Controller
      </button>

      <div style={{
        marginTop: '50px',
        background: 'rgba(0, 0, 0, 0.3)',
        padding: '25px',
        borderRadius: '15px',
        fontSize: '14px',
        textAlign: 'center',
        maxWidth: '600px'
      }}>
        <h3 style={{ margin: '0 0 15px 0', color: '#9C77E7' }}>🎥 Third-Person Camera System</h3>
        <div style={{ textAlign: 'left' }}>
          <div>✅ <strong>Camera follows character</strong> smoothly</div>
          <div>✅ <strong>Drag mouse</strong> to rotate camera around character</div>
          <div>✅ <strong>Mouse wheel</strong> to zoom in/out (3-20 units)</div>
          <div>✅ <strong>WASD movement</strong> relative to camera direction</div>
          <div>✅ <strong>Diagonal movement</strong> - W+A, W+D, S+A, S+D</div>
          <div>✅ <strong>Character faces movement direction</strong></div>
          <div>✅ <strong>Model size: 2x larger</strong></div>
          <div>✅ <strong>Animations looping continuously</strong></div>
        </div>
      </div>
    </div>
  )
}

// 🎯 MAIN APP COMPONENT
function App() {
  const [currentPage, setCurrentPage] = useState('home')

  const renderPage = () => {
    switch (currentPage) {
      case 'home':
        return <HomePage onNavigate={setCurrentPage} />
      case 'character-controller':
        return <CharacterControllerPage onNavigate={setCurrentPage} />
      default:
        return <HomePage onNavigate={setCurrentPage} />
    }
  }

  return renderPage()
}

export default App