
import secrets

from hashlib import sha256
from time import monotonic

from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import (
    decode_dss_signature
)


# ==================================================
# 1. CRYPTOGRAPHIC CONFIGURATION
# ==================================================

# ECDSA using SHA-256 as the hashing algorithm.

ALGORITHM = ec.ECDSA(hashes.SHA256())


# ==================================================
# 2. KEY GENERATION
# ==================================================

def generate_keys():

    # Generate a private key using NIST P-256.

    private_key = ec.generate_private_key(
        ec.SECP256R1()
    )

    # Derive the corresponding public key.

    public_key = private_key.public_key()

    return private_key, public_key


# ==================================================
# 3. SERVER CHALLENGE GENERATION
# ==================================================

def create_challenge(ttl=60):

    # Generate a random 256-bit nonce.

    return {
        "nonce": secrets.token_bytes(32),
        "expires_at": monotonic() + ttl,
        "used": False,
    }


# ==================================================
# 4. CLIENT SIGNATURE GENERATION
# ==================================================

def sign_challenge(private_key, nonce):

    # Sign the server challenge using the private key.
    # SHA-256 hashing is performed internally.

    return private_key.sign(
        nonce,
        ALGORITHM
    )


# ==================================================
# 5. SERVER SIGNATURE VERIFICATION
# ==================================================

def verify_challenge(
    public_key,
    challenge,
    signature
):

    # Reject previously used or expired challenges.

    if (
        challenge["used"]
        or monotonic() >= challenge["expires_at"]
    ):
        return False

    # Each challenge allows only one attempt.

    challenge["used"] = True

    try:

        # Verify using the registered public key.

        public_key.verify(
            signature,
            challenge["nonce"],
            ALGORITHM
        )

        return True

    except InvalidSignature:

        return False


# ==================================================
# 6. TEST RESULT REPORTING
# ==================================================

def report(label, actual, expected):

    passed = actual == expected

    decision = (
        "ACCESS GRANTED"
        if actual
        else "ACCESS DENIED"
    )

    status = "PASS" if passed else "FAIL"

    print(f"{label}: {decision} [{status}]")

    return passed


# ==================================================
# 7. MAIN PROGRAM
# ==================================================

def main():

    print("=" * 55)
    print("ECDSA PASSWORDLESS AUTHENTICATION DEMO")
    print("=" * 55)

    # ----------------------------------------------
    # Generate cryptographic key pair.
    # ----------------------------------------------

    private_key, public_key = generate_keys()

    coordinates = public_key.public_numbers()

    print("Public Key X:", coordinates.x)
    print("Public Key Y:", coordinates.y)

    # ----------------------------------------------
    # Generate server challenge.
    # ----------------------------------------------

    challenge = create_challenge()

    print("Nonce:", challenge["nonce"].hex())

    # Display SHA-256 for educational purposes.
    # Signing still receives the original nonce.

    print(
        "SHA-256:",
        sha256(challenge["nonce"]).hexdigest()
    )

    # ----------------------------------------------
    # Generate digital signature.
    # ----------------------------------------------

    signature = sign_challenge(
        private_key,
        challenge["nonce"]
    )

    r, s = decode_dss_signature(signature)

    print("Signature r:", r)
    print("Signature s:", s)

    print("\nAUTHENTICATION TESTS")

    results = []

    # ----------------------------------------------
    # TEST 1: Valid signature.
    # ----------------------------------------------

    results.append(
        report(
            "1. Valid signature",
            verify_challenge(
                public_key,
                challenge,
                signature
            ),
            True
        )
    )

    # ----------------------------------------------
    # TEST 2: Replay attack.
    # ----------------------------------------------

    results.append(
        report(
            "2. Replay attack",
            verify_challenge(
                public_key,
                challenge,
                signature
            ),
            False
        )
    )

    # ----------------------------------------------
    # TEST 3: Incorrect private key.
    # ----------------------------------------------

    other_private_key, _ = generate_keys()

    challenge = create_challenge()

    signature = sign_challenge(
        other_private_key,
        challenge["nonce"]
    )

    results.append(
        report(
            "3. Incorrect private key",
            verify_challenge(
                public_key,
                challenge,
                signature
            ),
            False
        )
    )

    # ----------------------------------------------
    # TEST 4: Modified challenge.
    # ----------------------------------------------

    challenge = create_challenge()

    signature = sign_challenge(
        private_key,
        challenge["nonce"] + b"modified"
    )

    results.append(
        report(
            "4. Modified challenge",
            verify_challenge(
                public_key,
                challenge,
                signature
            ),
            False
        )
    )

    # ----------------------------------------------
    # TEST 5: Expired challenge.
    # ----------------------------------------------

    challenge = create_challenge(ttl=0)

    signature = sign_challenge(
        private_key,
        challenge["nonce"]
    )

    results.append(
        report(
            "5. Expired challenge",
            verify_challenge(
                public_key,
                challenge,
                signature
            ),
            False
        )
    )

    # ----------------------------------------------
    # Final testing summary.
    # ----------------------------------------------

    print(
        f"\nTotal: {sum(results)}/{len(results)} "
        "tests passed"
    )

    return 0 if all(results) else 1


# ==================================================
# 8. PROGRAM ENTRY POINT
# ==================================================

if __name__ == "__main__":

    raise SystemExit(main())
