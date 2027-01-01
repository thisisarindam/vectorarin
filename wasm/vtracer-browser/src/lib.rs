use wasm_bindgen::prelude::*;
use vtracer::{Clustering, ColorImage, Config, FitMode, Hierarchical, Session};

fn make_config(
    mode: &str,
    max_colors: u32,
    clustering: &str,
    filter_speckle: u32,
    simplify: f64,
    watershed_detail: u32,
    corner_threshold: u32,
    length_threshold: f64,
    max_iterations: u32,
    splice_threshold: u32,
    optimize: u32,
) -> Result<Config, JsValue> {
    let fit = match mode {
        "pixel" => FitMode::Pixel,
        "polygon" => FitMode::Polygon,
        "spline" => FitMode::Spline,
        "lineart" => FitMode::LineArt,
        _ => return Err(JsValue::from_str("Unsupported fitting mode")),
    };
    let cluster = match clustering {
        "color" => Clustering::ColorCluster,
        "binary" => Clustering::Binary,
        "watershed" => Clustering::Watershed,
        _ => return Err(JsValue::from_str("Unsupported segmentation strategy")),
    };
    let mut config = Config::default();
    config.mode = fit;
    config.clustering = cluster;
    config.hierarchical = Hierarchical::Cutout;
    config.max_colors = Some(max_colors.clamp(2, 64) as usize);
    config.filter_speckle = filter_speckle.clamp(0, 32) as usize;
    config.simplify = if simplify > 0.0 { Some(simplify.min(8.0)) } else { None };
    config.watershed_detail = watershed_detail.clamp(1, 512);
    config.corner_threshold = corner_threshold.clamp(0, 180) as i32;
    config.length_threshold = length_threshold.clamp(0.5, 32.0);
    config.max_iterations = max_iterations.clamp(1, 30) as usize;
    config.splice_threshold = splice_threshold.clamp(0, 180) as i32;
    config.optimize = optimize.clamp(0, 2) as u8;
    Ok(config)
}

fn make_image(rgba: &[u8], width: u32, height: u32) -> Result<ColorImage, JsValue> {
    let expected = (width as usize)
        .checked_mul(height as usize)
        .and_then(|n| n.checked_mul(4))
        .ok_or_else(|| JsValue::from_str("Image dimensions overflow"))?;
    if width == 0 || height == 0 || rgba.len() != expected {
        return Err(JsValue::from_str("Invalid RGBA buffer dimensions"));
    }
    Ok(ColorImage { pixels: rgba.to_vec(), width: width as usize, height: height as usize })
}

#[wasm_bindgen]
pub struct BrowserSession {
    inner: Session,
}

#[wasm_bindgen]
impl BrowserSession {
    #[wasm_bindgen(constructor)]
    pub fn new(rgba: &[u8], width: u32, height: u32) -> Result<BrowserSession, JsValue> {
        Ok(Self { inner: Session::new(make_image(rgba, width, height)?) })
    }

    pub fn render_svg(
        &mut self,
        mode: &str,
        max_colors: u32,
        clustering: &str,
        filter_speckle: u32,
        simplify: f64,
        watershed_detail: u32,
        corner_threshold: u32,
        length_threshold: f64,
        max_iterations: u32,
        splice_threshold: u32,
        optimize: u32,
    ) -> Result<String, JsValue> {
        let config = make_config(mode, max_colors, clustering, filter_speckle, simplify,
            watershed_detail, corner_threshold, length_threshold, max_iterations, splice_threshold, optimize)?;
        self.inner.render_svg(&config).map_err(|e| JsValue::from_str(&e.to_string()))
    }
}

#[wasm_bindgen]
pub fn convert_rgba(
    rgba: &[u8],
    width: u32,
    height: u32,
    mode: &str,
    max_colors: u32,
    clustering: &str,
    filter_speckle: u32,
    simplify: f64,
    watershed_detail: u32,
    corner_threshold: u32,
    length_threshold: f64,
    max_iterations: u32,
    splice_threshold: u32,
    optimize: u32,
) -> Result<String, JsValue> {
    let image = make_image(rgba, width, height)?;
    let config = make_config(mode, max_colors, clustering, filter_speckle, simplify,
        watershed_detail, corner_threshold, length_threshold, max_iterations, splice_threshold, optimize)?;
    let pipeline = config.build().map_err(|e| JsValue::from_str(&e.to_string()))?;
    pipeline.to_svg(&image).map_err(|e| JsValue::from_str(&e.to_string()))
}
