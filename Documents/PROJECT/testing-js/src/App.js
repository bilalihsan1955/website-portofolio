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
        <div>Drag Mouse: Rotate (360° horizontal, limited vertical)</div>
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

  // Current animation action references
  const currentAnimationAction = useRef(null)
  const courseActionRef = useRef(null)
  const poseActionRef = useRef(null)
  const isWalkingMode = useRef(false)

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

      // Set initial mode to idle and apply animation
      isWalkingMode.current = false

      // Find and play initial idle pose animation
      const poseAnimation = animations.find(anim =>
        anim.name.toLowerCase().includes('pose') ||
        anim.name.toLowerCase().includes('idle') ||
        anim.name.toLowerCase().includes('stand')
      )

      if (poseAnimation) {
        const poseAction = mixerRef.current.clipAction(poseAnimation)
        poseAction.reset()
        poseAction.loop = THREE.LoopRepeat
        poseAction.repetitions = Infinity
        poseAction.clampWhenFinished = false
        poseAction.enabled = true
        poseAction.paused = false
        poseAction.timeScale = 1
        poseAction.weight = 1
        poseAction.play()
        poseActionRef.current = poseAction
        currentAnimationAction.current = poseAction
        console.log('✅ Initial IDLE pose animation started:', poseAnimation.name)
      }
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
      // BOTH animations active when walking
      const newState = {
        course_chapeau: true,
        pose_chapeau: true
      }
      console.log('🎯 Setting WALKING state:', newState)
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
      if (currentState.course_chapeau && currentState.pose_chapeau) {
        animationElement.innerHTML = 'course_chapeau: true + pose_chapeau: true (BOTH ACTIVE)'
        animationElement.style.color = '#00ff00'
      } else if (currentState.pose_chapeau && !currentState.course_chapeau) {
        animationElement.innerHTML = 'pose_chapeau: true (IDLE)'
        animationElement.style.color = '#9C77E7'
      }
    }
  }

  // Apply animations to the model - BOTH animations when walking
  const applyModelAnimations = (animationState) => {
    if (!mixerRef.current || !animations) return

    // Find both animations
    const courseAnimation = animations.find(anim =>
      anim.name.toLowerCase().includes('course') ||
      anim.name.toLowerCase().includes('walk') ||
      anim.name.toLowerCase().includes('run') ||
      anim.name.toLowerCase().includes('move')
    )

    const poseAnimation = animations.find(anim =>
      anim.name.toLowerCase().includes('pose') ||
      anim.name.toLowerCase().includes('idle') ||
      anim.name.toLowerCase().includes('stand')
    )

    // BOTH animations active when walking
    if (animationState.course_chapeau && animationState.pose_chapeau) {
      console.log('🏃 Playing BOTH animations:', courseAnimation?.name, '+', poseAnimation?.name)

      // Only setup if transitioning from idle to walking
      if (!isWalkingMode.current) {
        console.log('🔄 Transitioning to WALKING mode')
        isWalkingMode.current = true

        // Play course_chapeau animation
        if (courseAnimation) {
          const courseAction = mixerRef.current.clipAction(courseAnimation)
          courseAction.reset()
          courseAction.loop = THREE.LoopRepeat
          courseAction.repetitions = Infinity
          courseAction.clampWhenFinished = false
          courseAction.enabled = true
          courseAction.paused = false
          courseAction.timeScale = 1.5
          courseAction.weight = 1
          courseAction.play()
          courseActionRef.current = courseAction
          console.log('▶️ Started course animation')
        }

        // Play pose_chapeau animation simultaneously
        if (poseAnimation) {
          const poseAction = mixerRef.current.clipAction(poseAnimation)
          poseAction.reset()
          poseAction.loop = THREE.LoopRepeat
          poseAction.repetitions = Infinity
          poseAction.clampWhenFinished = false
          poseAction.enabled = true
          poseAction.paused = false
          poseAction.timeScale = 1.5
          poseAction.weight = 1
          poseAction.play()
          poseActionRef.current = poseAction
          console.log('▶️ Started walking pose animation')
        }

        currentAnimationAction.current = courseActionRef.current
      }

      console.log('✅ BOTH animations looping')
    }
    // Only pose_chapeau when idle
    else if (animationState.pose_chapeau && !animationState.course_chapeau) {

      // Only setup if transitioning from walking to idle
      if (isWalkingMode.current) {
        console.log('🔄 Transitioning to IDLE mode')
        isWalkingMode.current = false

        // Stop course animation immediately
        if (courseActionRef.current) {
          courseActionRef.current.stop()
          courseActionRef.current = null
          console.log('⏹️ Stopped course animation')
        }

        // Stop and restart pose animation to ensure only idle pose plays
        if (poseAnimation) {
          // Stop existing pose action
          if (poseActionRef.current) {
            poseActionRef.current.stop()
            poseActionRef.current = null
          }

          // Start fresh idle pose animation
          const poseAction = mixerRef.current.clipAction(poseAnimation)
          poseAction.reset()
          poseAction.loop = THREE.LoopRepeat
          poseAction.repetitions = Infinity
          poseAction.clampWhenFinished = false
          poseAction.enabled = true
          poseAction.paused = false
          poseAction.timeScale = 1
          poseAction.weight = 1
          poseAction.fadeIn(0.1)
          poseAction.play()
          poseActionRef.current = poseAction
          currentAnimationAction.current = poseAction
          console.log('▶️ Started fresh IDLE pose animation (no walking)')
        }
      }

      console.log('✅ IDLE animation active')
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
        // Don't change timeScale here - keep whatever was set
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
        color={animationsState.course_chapeau && animationsState.pose_chapeau ? '#00ff00' : '#9C77E7'}
        fontSize={0.2}
        anchorX="center"
        anchorY="middle"
      >
        {animationsState.course_chapeau && animationsState.pose_chapeau
          ? 'COURSE + POSE (BOTH ACTIVE)'
          : 'POSE_CHAPEAU (IDLE)'}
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
  const cameraOffset = useRef({ distance: 10, height: 4, angle: 0, pitch: 0 })
  const isDragging = useRef(false)
  const lastMouseX = useRef(0)
  const lastMouseY = useRef(0)

  useEffect(() => {
    const canvas = gl.domElement

    const handleMouseDown = (e) => {
      if (e.button === 0) { // Left click
        isDragging.current = true
        lastMouseX.current = e.clientX
        lastMouseY.current = e.clientY
      }
    }

    const handleMouseMove = (e) => {
      if (isDragging.current) {
        const deltaX = e.clientX - lastMouseX.current
        const deltaY = e.clientY - lastMouseY.current

        // Horizontal rotation (yaw)
        cameraOffset.current.angle -= deltaX * 0.005

        // Vertical rotation (pitch) - can look down but limited by ground
        cameraOffset.current.pitch += deltaY * 0.005
        // Clamp pitch: -45° (look down) to +70° (look up)
        // Ground collision will prevent going below ground
        cameraOffset.current.pitch = Math.max(-Math.PI / 4, Math.min(Math.PI * 0.39, cameraOffset.current.pitch))

        lastMouseX.current = e.clientX
        lastMouseY.current = e.clientY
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
    const { distance, height, angle, pitch } = cameraOffset.current

    // Calculate camera position with pitch (vertical rotation)
    const horizontalDistance = distance * Math.cos(pitch)
    const verticalOffset = distance * Math.sin(pitch)

    const cameraX = position.x + Math.sin(angle) * horizontalDistance
    const cameraZ = position.z + Math.cos(angle) * horizontalDistance
    let cameraY = position.y + height + verticalOffset

    // IMPORTANT: Prevent camera from going below ground level
    // Ground is at y = 0, add small offset (0.5) to stay above
    const minCameraHeight = 0.5
    cameraY = Math.max(minCameraHeight, cameraY)

    // Smooth camera follow
    camera.position.lerp(new THREE.Vector3(cameraX, cameraY, cameraZ), 0.1)

    // Look at character center
    const lookAtTarget = new THREE.Vector3(position.x, position.y + 1, position.z)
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
          <div>✅ <strong>Drag mouse horizontally</strong> - Rotate 360° around character</div>
          <div>✅ <strong>Drag mouse vertically</strong> - Tilt camera (-45° to +70°, auto-stops at ground)</div>
          <div>✅ <strong>Mouse wheel</strong> to zoom in/out (3-20 units)</div>
          <div>✅ <strong>WASD movement</strong> relative to camera direction</div>
          <div>✅ <strong>Diagonal movement</strong> - W+A, W+D, S+A, S+D</div>
          <div>✅ <strong>Both animations active</strong> when walking (course + pose)</div>
          <div>✅ <strong>Model size: 2x larger</strong></div>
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