"""Generic browser session management"""

import glob
import logging
import os
import random
import shutil
import time

from selenium.common.exceptions import SessionNotCreatedException, WebDriverException
from seleniumbase import SB

DEFAULT_PROFILE_DIR = os.path.abspath(
    os.getenv("BROWSER_PROFILE_DIR", "/tmp/browser_profiles/profile_1")
)

# Configure logging
logger = logging.getLogger(__name__)

# Configuration
UC_TOGGLE = True
USE_CDP_MODE = False  # Enable CDP Mode for stealth browsing


def _sleep(min_time, max_time):
    """Sleep for a random duration between min_time and max_time"""
    sleep_time = random.uniform(min_time, max_time)
    logger.debug(f"Sleeping for {sleep_time:.2f} seconds.")
    time.sleep(sleep_time)


class BrowserSession:
    """Manages browser session lifecycle and navigation"""

    def __init__(self, data_dir=None, uc=None, use_cdp=None):
        """
        Initialize browser session configuration
        Args:
            data_dir: Path to browser profile directory
            uc: Whether to use undetected-chromedriver mode
            use_cdp: Whether to use CDP Mode for stealth browsing
        """
        self.data_dir = os.path.abspath(data_dir) if data_dir else DEFAULT_PROFILE_DIR
        self.uc_toggle = uc if uc is not None else UC_TOGGLE
        self.use_cdp = use_cdp if use_cdp is not None else USE_CDP_MODE
        self.sb = None
        self._sb_context = None
        self._cdp_active = False  # Track CDP activation state

    def start(self):
        """Start the browser session"""
        if self.sb is not None:
            logger.info("Browser session already started.")
            return self

        self._ensure_profile_dir()

        max_attempts = 3
        for attempt in range(1, max_attempts + 1):
            try:
                self._cleanup_chrome_artifacts()

                # Chrome options for Docker environment with Xvfb
                chrome_options = [
                    "--no-sandbox",
                    "--disable-dev-shm-usage",
                    "--disable-setuid-sandbox",
                    "--disable-extensions",
                    "--disable-blink-features=AutomationControlled",
                    "--window-size=1920,1080",
                ]
                
                self._sb_context = SB(
                    uc=self.uc_toggle,
                    pls="eager",
                    sjw=True,
                    user_data_dir=self.data_dir,
                    locale="ru",  # Russian locale for Russian sites
                    headless=False,  # Use Xvfb instead of headless
                    ad_block=True,  # Block ads for faster loading
                    chromium_arg=",".join(chrome_options),
                )

                self.sb = self._sb_context.__enter__()
                self.sb.maximize_window()
                logger.info("Browser session started.")
                return self

            except (SessionNotCreatedException, WebDriverException) as exc:
                logger.warning(
                    "Attempt %s/%s: failed to start Chrome session (%s). "
                    "Clearing profile and retrying...",
                    attempt,
                    max_attempts,
                    exc,
                    exc_info=True,
                )
                self._reset_context()
                self.clear_profile()
                self._cleanup_chrome_artifacts()
                self._ensure_profile_dir()
                _sleep(2, 4)
            except Exception as exc:
                logger.error(
                    "Unexpected error starting browser session on attempt %s/%s: %s",
                    attempt,
                    max_attempts,
                    exc,
                    exc_info=True,
                )
                self._reset_context()
                if attempt == max_attempts:
                    raise
                _sleep(2, 4)

        raise RuntimeError("Failed to start browser session after multiple attempts")

    def close(self, force=False):
        """
        Close the browser session

        Args:
            force: If True, forcefully close and suppress all errors (useful for shutdown)
        """
        if self.sb is None and self._sb_context is None:
            return

        try:
            # In CDP mode, directly quit the browser without reconnecting
            # to avoid event loop conflicts during shutdown
            if self._cdp_active or force:
                logger.info("Closing browser session (CDP mode)...")
                try:
                    # Try to quit browser directly
                    if hasattr(self.sb, "driver") and self.sb.driver:
                        self.sb.driver.quit()
                except Exception as e:
                    if not force:
                        logger.debug(f"Could not quit driver directly: {e}")

                # Skip normal context exit for CDP mode
                self.sb = None
                self._sb_context = None
                self._cdp_active = False
                logger.info("Browser session closed.")
                return

            # Normal mode - use standard context exit
            self._sb_context.__exit__(None, None, None)
            logger.info("Browser session closed.")
        except Exception as e:
            # Suppress all errors if force=True (during shutdown)
            if force:
                logger.debug(f"Suppressed error during forced close: {e}")
            # Ignore event loop related errors during shutdown
            elif "future belongs to a different loop" in str(e):
                logger.debug(f"Ignoring event loop error during shutdown: {e}")
            else:
                logger.warning(f"Error during browser close: {e}")
        finally:
            self.sb = None
            self._sb_context = None
            self._cdp_active = False

    def __enter__(self):
        """Context manager entry - initialize browser"""
        return self.start()

    def __exit__(self, exc_type, exc_val, exc_tb):
        """Context manager exit - cleanup browser"""
        self.close()

    def navigate_to(self, url):
        """
        Navigate to URL using CDP Mode if enabled
        Args:
            url: Target URL to navigate to
        """
        if self.sb is None:
            raise RuntimeError("Browser session not started. Call start() first.")

        if self.use_cdp and self.uc_toggle:
            # Use CDP Mode for stealth navigation
            logger.info(f"[CDP Mode] Activating CDP and navigating to: {url}")
            self.sb.activate_cdp_mode(url)
            self._cdp_active = True
            logger.info("[CDP Mode] CDP Mode activated, WebDriver disconnected")
        elif self.uc_toggle:
            self.sb.uc_open_with_reconnect(url, 2)
        else:
            self.sb.open(url)

    def get_driver(self):
        """Get the underlying SeleniumBase driver"""
        return self.sb

    def is_active(self):
        """Check if browser session is active"""
        return self.sb is not None

    def is_cdp_active(self):
        """Check if CDP Mode is currently active"""
        return self._cdp_active

    def reconnect_webdriver(self):
        """Reconnect WebDriver (exits CDP Mode)"""
        if self.sb and self._cdp_active:
            logger.info("[CDP Mode] Reconnecting WebDriver...")
            self.sb.reconnect()
            self._cdp_active = False
            logger.info("[CDP Mode] WebDriver reconnected")

    def disconnect_webdriver(self):
        """Disconnect WebDriver (activates CDP Mode style navigation)"""
        if self.sb and not self._cdp_active:
            logger.info("[CDP Mode] Disconnecting WebDriver...")
            self.sb.disconnect()
            self._cdp_active = True
            logger.info("[CDP Mode] WebDriver disconnected")

    def reset_page(self):
        """Navigate to about:blank to clear page state"""
        if self.sb is None:
            return

        try:
            if self._cdp_active:
                # In CDP mode, use CDP navigation
                logger.info("[CDP Mode] Resetting page to about:blank")
                self.sb.cdp.open("about:blank")
            else:
                # In regular mode, use standard navigation
                logger.info("Resetting page to about:blank")
                self.sb.open("about:blank")
        except Exception as e:
            logger.warning(f"Failed to reset page: {e}")

    def clear_profile(self):
        """Clear browser profile directory"""
        if os.path.exists(self.data_dir):
            try:
                shutil.rmtree(self.data_dir)
                logger.info(f"Cleared profile directory: {self.data_dir}")
            except Exception as e:
                logger.error(f"Error clearing profile directory: {e}")

    def _ensure_profile_dir(self):
        try:
            os.makedirs(self.data_dir, exist_ok=True)
        except Exception as exc:
            logger.error(f"Unable to create profile directory {self.data_dir}: {exc}")
            raise

    def _reset_context(self):
        if self._sb_context is not None:
            try:
                self._sb_context.__exit__(None, None, None)
            except Exception as exc:
                logger.debug(f"Error while resetting SeleniumBase context: {exc}")
        self._sb_context = None
        self.sb = None

    def _cleanup_chrome_artifacts(self):
        lock_files = [
            "DevToolsActivePort",
            "SingletonCookie",
            "SingletonLock",
            "SingletonSocket",
        ]

        for filename in lock_files:
            path = os.path.join(self.data_dir, filename)
            try:
                if os.path.islink(path) or os.path.isfile(path):
                    os.unlink(path)
                elif os.path.isdir(path):
                    shutil.rmtree(path, ignore_errors=True)
            except FileNotFoundError:
                continue
            except Exception as exc:
                logger.debug(f"Unable to remove Chrome artifact {path}: {exc}")

        tmp_patterns = (
            "/tmp/.com.google.Chrome*",
            "/tmp/DevToolsActivePort",
            "/tmp/Singleton*",
            "/tmp/.org.chromium.Chromium*",
        )

        for pattern in tmp_patterns:
            for temp_path in glob.glob(pattern):
                try:
                    if os.path.isdir(temp_path) and not os.path.islink(temp_path):
                        shutil.rmtree(temp_path, ignore_errors=True)
                    else:
                        os.unlink(temp_path)
                except FileNotFoundError:
                    continue
                except Exception as exc:
                    logger.debug(
                        f"Unable to remove temp Chrome artifact {temp_path}: {exc}"
                    )

    def recreate_session(self):
        """
        Recreate browser session with fresh profile
        Closes current session, clears profile, and starts new session
        """
        logger.info("Recreating browser session...")
        self.close()
        _sleep(1, 2)
        self.clear_profile()
        _sleep(1, 2)
        self.start()
        logger.info("Browser session recreated with fresh profile.")
